"""
Mandi Gate Check-In & Dynamic Arrival Tolerance Router
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db, SlotBooking
from ..models.schemas import GateArriveRequest, GateArriveResponse
from ..engines.queuing_engine import DynamicArrivalWindow
from .ws_router import manager

gate_router = APIRouter(prefix="/api/v1/gate", tags=["Mandi Gate & Toll Pass"])

@gate_router.post("/arrive", response_model=GateArriveResponse)
async def arrive_at_gate(payload: GateArriveRequest, db: Session = Depends(get_db)):
    """Record vehicle arrival with dynamic ±45 min tolerance window verification & boom barrier relay."""
    booking = db.query(SlotBooking).filter(SlotBooking.token_no == payload.token_no).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Token number not found.")

    now = datetime.now()
    tolerance_res = DynamicArrivalWindow.validate_arrival(
        slot_window=booking.slot_window,
        target_date=booking.booked_date,
        arrival_dt=now
    )

    booking.status = "ARRIVED"
    booking.arrival_time = now
    if payload.vehicle_number:
        booking.vehicle_number = payload.vehicle_number
    db.commit()

    boom_cmd = "OPEN" if tolerance_res["is_valid"] else "HOLD_GATE"

    # Broadcast gate arrival
    await manager.broadcast_mandi(booking.mandi.mandi_id, {
        "event": "GATE_ARRIVAL",
        "token_no": booking.token_no,
        "status": "ARRIVED",
        "tolerance_status": tolerance_res["tolerance_status"],
        "boom_barrier": boom_cmd
    })

    return GateArriveResponse(
        success=True,
        token_no=booking.token_no,
        status="ARRIVED",
        arrival_time=now.strftime("%H:%M:%S"),
        tolerance_status=tolerance_res["tolerance_status"],
        minutes_from_window=tolerance_res["minutes_from_window"],
        boom_barrier_command=boom_cmd,
        queue_position=booking.queue_position,
        estimated_wait_minutes=round(max(booking.queue_position * 4.0, 8.0), 1),
        message=tolerance_res["message"]
    )
