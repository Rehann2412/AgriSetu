"""
Industrial Weighbridge & NIR Moisture Assay Telemetry Router
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db, SlotBooking, WeighmentRecord
from ..models.schemas import WeighbridgeProcessRequest, WeighbridgeProcessResponse
from ..engines.telemetry_engine import TelemetryEngine
from .ws_router import manager

weighbridge_router = APIRouter(prefix="/api/v1/weighbridge", tags=["Weighbridge & IoT"])

@weighbridge_router.post("/process", response_model=WeighbridgeProcessResponse)
async def process_weighment(payload: WeighbridgeProcessRequest, db: Session = Depends(get_db)):
    """Process dual RS-232 Gross/Tare weighment and NIR moisture assay dockage."""
    booking = db.query(SlotBooking).filter(SlotBooking.token_no == payload.token_no).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Token number not found.")

    calc = TelemetryEngine.calculate_weights_and_deductions(
        gross_weight_kg=payload.gross_weight_kg,
        tare_weight_kg=payload.tare_weight_kg,
        moisture_pct=payload.moisture_pct,
        crop_type=booking.crop_type
    )

    rec = booking.weighment_record
    if not rec:
        rec = WeighmentRecord(
            booking_id=booking.id,
            gross_weight_kg=calc["gross_weight_kg"],
            tare_weight_kg=calc["tare_weight_kg"],
            net_weight_kg=calc["raw_net_weight_kg"],
            moisture_pct=calc["moisture_pct"],
            faq_grade=calc["faq_grade"],
            deduction_kg=calc["deduction_kg"],
            final_payable_quintals=calc["final_net_quintals"],
            msp_rate_per_quintal=calc["msp_rate"],
            officer_id=payload.scale_officer_id,
            weighbridge_id=payload.weighbridge_id,
            moisture_sensor_id=payload.moisture_sensor_id
        )
        db.add(rec)
    else:
        rec.gross_weight_kg = calc["gross_weight_kg"]
        rec.tare_weight_kg = calc["tare_weight_kg"]
        rec.net_weight_kg = calc["raw_net_weight_kg"]
        rec.moisture_pct = calc["moisture_pct"]
        rec.faq_grade = calc["faq_grade"]
        rec.deduction_kg = calc["deduction_kg"]
        rec.final_payable_quintals = calc["final_net_quintals"]
        rec.msp_rate_per_quintal = calc["msp_rate"]

    booking.status = "WEIGHED" if not calc["is_rejected"] else "REJECTED_BUFFER"
    db.commit()

    # Broadcast weighment complete
    await manager.broadcast_mandi(booking.mandi.mandi_id, {
        "event": "WEIGHMENT_COMPLETED",
        "token_no": booking.token_no,
        "net_quintals": calc["final_net_quintals"],
        "faq_grade": calc["faq_grade"],
        "is_rejected": calc["is_rejected"]
    })

    return WeighbridgeProcessResponse(
        success=True,
        token_no=booking.token_no,
        gross_weight_kg=calc["gross_weight_kg"],
        tare_weight_kg=calc["tare_weight_kg"],
        raw_net_weight_kg=calc["raw_net_weight_kg"],
        moisture_pct=calc["moisture_pct"],
        faq_grade=calc["faq_grade"],
        moisture_deduction_kg=calc["deduction_kg"],
        final_net_weight_kg=calc["final_net_weight_kg"],
        final_net_quintals=calc["final_net_quintals"],
        msp_rate=calc["msp_rate"],
        total_payable_inr=calc["total_payable_inr"],
        is_rejected=calc["is_rejected"],
        rejection_reason=calc["rejection_reason"],
        serial_frame_gross=calc["serial_frame_gross"],
        serial_frame_tare=calc["serial_frame_tare"],
        message="Dual RS-232 telemetry processed. Moisture assay certified."
    )
