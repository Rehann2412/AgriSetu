"""
Slot Booking, Token Headway & Live Mandi Telemetry Router
"""
import hashlib
import random
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db, Mandi, Farmer, SlotBooking, AuditLog
from ..models.schemas import SlotBookRequest, SlotBookResponse
from ..engines.queuing_engine import KendallMMCQueue, DynamicArrivalWindow
from ..engines.cadastral_engine import CadastralSentinel
from ..engines.haversine_engine import HaversineLoadBalancer
from ..config import MSP_RATES
from .ws_router import manager

slot_router = APIRouter(prefix="/api/v1", tags=["Slots & Mandis"])

@slot_router.get("/mandis/live")
def get_live_mandis(state: str = None, db: Session = Depends(get_db)):
    """Retrieve real-time queue stats, wait times & MSP rates across mandis."""
    query = db.query(Mandi).filter(Mandi.is_active == True)
    if state:
        query = query.filter(Mandi.state.ilike(f"%{state}%"))
    mandis = query.all()

    results = []
    for m in mandis:
        active_q = db.query(SlotBooking).filter(
            SlotBooking.mandi_id == m.id,
            SlotBooking.status.in_(["BOOKED", "ARRIVED"])
        ).count()

        # Kendall M/M/c math
        lam = round(12.0 + (active_q * 1.5), 1)
        mu = round(m.service_rate_tons_hr / 4.0, 1)  # ~4.5 trucks/hr/lane
        c = m.operational_lanes

        metrics = KendallMMCQueue.compute_queue_metrics(
            arrival_rate_lambda=lam,
            service_rate_mu_per_lane=mu,
            operational_lanes_c=c,
            active_in_queue=active_q
        )

        results.append({
            "mandi_id": m.mandi_id,
            "code": m.code,
            "name": m.name,
            "district": m.district,
            "state": m.state,
            "latitude": m.latitude,
            "longitude": m.longitude,
            "operational_lanes": m.operational_lanes,
            "service_rate_tons_hr": m.service_rate_tons_hr,
            "active_queue_count": active_q,
            "utilization_rho": metrics["server_utilization_rho"],
            "estimated_wait_minutes": metrics["dynamic_wait_minutes"],
            "congestion_classification": metrics["congestion_classification"],
            "msp_rates": MSP_RATES
        })

    return {"count": len(results), "mandis": results, "timestamp": datetime.utcnow().isoformat()}

@slot_router.post("/slots/book", response_model=SlotBookResponse)
async def book_slot(payload: SlotBookRequest, db: Session = Depends(get_db)):
    """Book procurement slot with Khasra yield cap, Kendall M/M/c allocation & Haversine balancing."""
    farmer = db.query(Farmer).filter((Farmer.farmer_id == payload.farmer_id) | (Farmer.khasra_id == payload.farmer_id)).first()
    if not farmer:
        # Dynamically auto-provision newly generated farmer parcel
        khasra_data = CadastralSentinel.lookup_khasra(payload.farmer_id) or {}
        st_name = khasra_data.get("state", "Punjab")
        acres = khasra_data.get("acres", 6.5)
        f_rand = random.randint(100000, 999999)
        farmer = Farmer(
            farmer_id=f"FRM-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{f_rand}",
            aadhaar_hash=hashlib.sha256(f"{payload.farmer_id}-{f_rand}".encode()).hexdigest(),
            name=khasra_data.get("owner", f"Kisan {payload.farmer_id}"),
            mobile=f"9876{f_rand:06d}",
            state=st_name,
            district=khasra_data.get("district", "APMC Central District"),
            village=khasra_data.get("village", "Tehsil Gram"),
            khasra_id=payload.farmer_id,
            total_land_acres=acres,
            crop_type=payload.crop_type,
            bank_name="State Bank of India",
            bank_ifsc="SBIN0001234",
            bank_account_no=f"30{f_rand}45678"
        )
        db.add(farmer)
        db.commit()
        db.refresh(farmer)

    # 1. Anti-Cartel Sentinel Check
    quota = CadastralSentinel.verify_and_calculate_quota(
        khasra_no=farmer.khasra_id,
        declared_quantity_quintals=payload.quantity_quintals,
        crop_type=payload.crop_type,
        state=farmer.state
    )
    if not quota.get("is_valid"):
        # Log to Audit Sentinel
        audit = AuditLog(
            entity_type="CARTEL_BLOCK",
            entity_id=farmer.id,
            action="QUOTA_QUARANTINE",
            details_json=str(quota)
        )
        db.add(audit)
        db.commit()
        raise HTTPException(status_code=403, detail=quota)

    # 2. Target Mandi & Haversine Balancing
    target_mandi = db.query(Mandi).filter((Mandi.mandi_id == payload.preferred_mandi_id) | (Mandi.code == payload.preferred_mandi_id)).first()
    if not target_mandi:
        target_mandi = db.query(Mandi).first()

    all_mandis = db.query(Mandi).filter(Mandi.is_active == True).all()
    candidate_dicts = [
        {
            "mandi_id": m.mandi_id, "name": m.name, "latitude": m.latitude, "longitude": m.longitude,
            "utilization_rho": 0.5, "estimated_wait_minutes": 15.0
        } for m in all_mandis
    ]

    target_dict = {
        "mandi_id": target_mandi.mandi_id, "name": target_mandi.name, "latitude": target_mandi.latitude, "longitude": target_mandi.longitude,
        "utilization_rho": 0.6, "estimated_wait_minutes": 20.0
    }
    balance_res = HaversineLoadBalancer.evaluate_and_balance(target_dict, candidate_dicts)

    final_mandi = target_mandi
    rerouted_from = None
    reroute_reason = None
    if balance_res.get("rerouted"):
        alt_id = balance_res.get("alternate_mandi_id")
        alt_obj = db.query(Mandi).filter(Mandi.mandi_id == alt_id).first()
        if alt_obj:
            final_mandi = alt_obj
            rerouted_from = target_mandi.name
            reroute_reason = balance_res.get("reason")

    # 3. Create Token
    today = date.today()
    today_str = today.strftime("%Y%m%d")
    daily_seq = db.query(SlotBooking).filter(SlotBooking.booked_date == today).count() + 1
    token_no = f"TKN-{final_mandi.code}{daily_seq:03d}-{today_str}-{daily_seq:04d}"

    slot_windows = ["08:00-09:00", "09:00-10:00", "10:00-11:00", "11:00-12:00", "13:00-14:00", "14:00-15:00"]
    chosen_window = slot_windows[min(daily_seq % len(slot_windows), len(slot_windows)-1)]

    active_in_q = db.query(SlotBooking).filter(
        SlotBooking.mandi_id == final_mandi.id,
        SlotBooking.status.in_(["BOOKED", "ARRIVED"])
    ).count() + 1

    booking = SlotBooking(
        token_no=token_no,
        farmer_id=farmer.id,
        mandi_id=final_mandi.id,
        crop_type=payload.crop_type,
        booked_quantity_quintals=payload.quantity_quintals,
        booked_date=today,
        slot_window=chosen_window,
        queue_position=active_in_q,
        vehicle_type=payload.vehicle_type,
        num_bags=payload.num_bags,
        status="BOOKED"
    )
    db.add(booking)
    db.commit()

    msp = MSP_RATES.get(payload.crop_type.lower(), 2275.0)
    est_payout = round(payload.quantity_quintals * msp, 2)
    bounds = DynamicArrivalWindow.get_tolerance_bounds(chosen_window, today)

    # Broadcast via WebSocket
    await manager.broadcast_mandi(final_mandi.mandi_id, {
        "event": "NEW_SLOT_BOOKED",
        "token_no": token_no,
        "mandi_id": final_mandi.mandi_id,
        "crop_type": payload.crop_type,
        "quantity_quintals": payload.quantity_quintals,
        "queue_position": active_in_q
    })

    return SlotBookResponse(
        success=True,
        token_no=token_no,
        queue_position=active_in_q,
        slot_window=chosen_window,
        arrival_date=today.strftime("%Y-%m-%d"),
        tolerance_window=f"{bounds['early_tolerance_bound'].strftime('%H:%M')} to {bounds['late_tolerance_bound'].strftime('%H:%M')}",
        allocated_mandi_id=final_mandi.mandi_id,
        allocated_mandi_name=final_mandi.name,
        rerouted_from_mandi=rerouted_from,
        reroute_reason=reroute_reason,
        headway_minutes=round(active_in_q * 4.5, 1),
        estimated_wait_minutes=round(max(active_in_q * 4.0, 12.0), 1),
        msp_rate=msp,
        estimated_payout_inr=est_payout,
        yield_cap_quintals=quota.get("max_quota_allowed", 137.5),
        message="Slot confirmed. Smart Toll Pass valid with ±45 min tolerance window."
    )

@slot_router.get("/slots/token/{token_no}")
def get_token_status(token_no: str, db: Session = Depends(get_db)):
    """Lookup live token headway, stage index, and ETA."""
    booking = db.query(SlotBooking).filter(SlotBooking.token_no == token_no).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Token not found.")

    farmer = booking.farmer
    mandi = booking.mandi

    stage_order = ["BOOKED", "ARRIVED", "WEIGHED", "COMPLETED"]
    stage_idx = stage_order.index(booking.status) if booking.status in stage_order else 0

    return {
        "token_no": booking.token_no,
        "status": booking.status,
        "stage_index": stage_idx,
        "farmer_name": farmer.name,
        "farmer_id": farmer.farmer_id,
        "khasra_no": farmer.khasra_id,
        "mandi_name": mandi.name,
        "mandi_id": mandi.mandi_id,
        "crop_type": booking.crop_type,
        "quantity_quintals": booking.booked_quantity_quintals,
        "slot_window": booking.slot_window,
        "queue_position": booking.queue_position,
        "arrival_time": booking.arrival_time.isoformat() if booking.arrival_time else None,
        "has_weighment": booking.weighment_record is not None,
        "has_jform": booking.jform is not None
    }
