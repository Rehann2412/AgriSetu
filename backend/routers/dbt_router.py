"""
PFMS Direct Benefit Transfer (DBT) Payment Tracker Router
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db, SlotBooking, DBTTransaction
from ..models.schemas import DBTTrackResponse
from ..engines.dbt_engine import PBTEngine
from .ws_router import manager

dbt_router = APIRouter(prefix="/api/v1/dbt", tags=["PFMS DBT Settlement"])

@dbt_router.get("/track/{token_no}", response_model=DBTTrackResponse)
def track_dbt(token_no: str, db: Session = Depends(get_db)):
    """Track 5-stage PFMS payment progress with UTR lookup."""
    booking = db.query(SlotBooking).filter(SlotBooking.token_no == token_no).first()
    if not booking or not booking.jform or not booking.jform.dbt_transaction:
        raise HTTPException(status_code=404, detail="No active DBT record found for this token.")

    dbt = booking.jform.dbt_transaction
    farmer = booking.farmer
    curr_stage = dbt.status

    timeline = PBTEngine.get_timeline(curr_stage, dbt.utr_number)
    stage_idx = PBTEngine.get_stage_index(curr_stage)

    # Masked account
    acc = farmer.bank_account_no
    masked_acc = f"{acc[:3]}****{acc[-4:]}" if len(acc) >= 7 else "******1234"

    return DBTTrackResponse(
        token_no=token_no,
        farmer_name=farmer.name,
        bank_name=farmer.bank_name,
        bank_account_masked=masked_acc,
        bank_ifsc=farmer.bank_ifsc,
        amount_inr=dbt.amount_inr,
        current_stage=curr_stage,
        stage_index=stage_idx,
        total_stages=len(PBTEngine.STAGES),
        utr_number=dbt.utr_number,
        pfms_batch_no=dbt.pfms_batch_no,
        stages_timeline=timeline,
        is_settled=(curr_stage in ["BANK_CREDITED", "VERIFIED"])
    )

@dbt_router.post("/advance/{token_no}")
async def advance_dbt_stage(token_no: str, db: Session = Depends(get_db)):
    """Helper for live jury demo: advance DBT transaction to next stage."""
    booking = db.query(SlotBooking).filter(SlotBooking.token_no == token_no).first()
    if not booking or not booking.jform or not booking.jform.dbt_transaction:
        raise HTTPException(status_code=404, detail="DBT transaction not initiated.")

    dbt = booking.jform.dbt_transaction
    next_stage, new_utr = PBTEngine.advance_stage(dbt.status)

    dbt.status = next_stage
    if new_utr and not dbt.utr_number:
        dbt.utr_number = new_utr
        dbt.credited_at = datetime.utcnow()
    db.commit()

    # Broadcast payment update
    await manager.broadcast_mandi(booking.mandi.mandi_id, {
        "event": "DBT_STAGE_ADVANCED",
        "token_no": token_no,
        "new_stage": next_stage,
        "utr_number": dbt.utr_number
    })

    return {
        "token_no": token_no,
        "previous_stage": dbt.status,
        "current_stage": next_stage,
        "utr_number": dbt.utr_number,
        "is_settled": (next_stage in ["BANK_CREDITED", "VERIFIED"])
    }


@dbt_router.get("/ledger")
def get_hierarchical_dbt_ledger(
    state: str = "ALL",
    district: str = "ALL",
    mandi: str = "ALL",
    status_filter: str = "ALL",
    db: Session = Depends(get_db)
):
    """Pan-India Hierarchical DBT Ledger drilldown for Central/State/District Admins."""
    from ..database import Mandi, Farmer, JForm
    from sqlalchemy import func

    q = db.query(DBTTransaction).join(JForm).join(SlotBooking).join(Farmer).join(Mandi)

    if state and state != "ALL":
        q = q.filter(func.lower(Mandi.state) == func.lower(state))
    if district and district != "ALL":
        q = q.filter(func.lower(Mandi.district) == func.lower(district))
    if mandi and mandi != "ALL":
        q = q.filter((Mandi.name == mandi) | (Mandi.code == mandi) | (Mandi.mandi_id == mandi))
    if status_filter and status_filter != "ALL":
        q = q.filter(DBTTransaction.status == status_filter)

    transactions = q.order_by(DBTTransaction.id.desc()).limit(50).all()

    total_disbursed = sum(t.amount_inr for t in transactions if t.status in ["BANK_CREDITED", "VERIFIED"])
    total_pending = sum(t.amount_inr for t in transactions if t.status not in ["BANK_CREDITED", "VERIFIED"])

    records = []
    for t in transactions:
        b = t.jform.booking
        f = b.farmer
        m = b.mandi

        records.append({
            "dbt_id": t.id,
            "token_no": b.token_no,
            "farmer_name": f.name,
            "mobile": f.mobile,
            "state": m.state,
            "district": m.district,
            "mandi_name": m.name,
            "khasra_id": f.khasra_id,
            "crop_type": b.crop_type,
            "quantity_quintals": b.booked_quantity_quintals,
            "amount_inr": t.amount_inr,
            "status": t.status,
            "utr_number": t.utr_number or "PENDING_DISPATCH",
            "bank_account_masked": f"{f.bank_account_no[:3]}****{f.bank_account_no[-4:]}" if len(f.bank_account_no) >= 7 else "******8942",
            "bank_name": f.bank_name,
            "created_at": t.sanctioned_at.strftime("%Y-%m-%d %H:%M") if t.sanctioned_at else None
        })

    return {
        "status": "SUCCESS",
        "total_records": len(records),
        "total_disbursed_inr": total_disbursed,
        "total_pending_inr": total_pending,
        "data": records
    }
