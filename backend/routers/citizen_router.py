"""
Citizen Omnichannel Router (WhatsApp Bot Webhook & 1800 Multi-Lingual Voice IVR)
Strict Zero-Emoji Policy.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.schemas import WhatsAppWebhookRequest, IVRInputRequest
from ..engines.citizen_engine import CitizenIngestEngine
from .ws_router import manager

citizen_router = APIRouter(prefix="/api/v1/citizen", tags=["Citizen Ingest"])


@citizen_router.post("/whatsapp/webhook")
def whatsapp_webhook(payload: WhatsAppWebhookRequest):
    """Simulate incoming WhatsApp message handling."""
    resp = CitizenIngestEngine.parse_whatsapp_message(payload.body, payload.from_number)
    return {
        "status": "SUCCESS",
        "sender": payload.from_number,
        "response": resp
    }


@citizen_router.post("/ivr/respond")
async def ivr_respond(payload: IVRInputRequest, db: Session = Depends(get_db)):
    """Simulate 1800 IVR DTMF input processing and trigger real DB booking."""
    menu = CitizenIngestEngine.get_ivr_menu(
        payload.state_step,
        payload.digits_pressed,
        db=db,
        caller_phone="9876543210",
        language=payload.language or "hi-IN"
    )

    # Broadcast event if a new booking was physically placed via IVR
    if menu.get("booking_data") and menu["booking_data"].get("token_no"):
        b_data = menu["booking_data"]
        await manager.broadcast_all({
            "event": "NEW_IVR_BOOKING",
            "token_no": b_data["token_no"],
            "farmer_name": b_data.get("farmer_name", "Kisan"),
            "mandi_name": b_data.get("mandi_name", "APMC Mandi"),
            "crop": b_data.get("crop", "wheat"),
            "quantity_quintals": b_data.get("quantity_quintals", 30.0),
            "sms_text": b_data.get("sms_text", "")
        })

    return {
        "call_id": payload.call_id,
        "audio_text": menu["audio_text"],
        "next_step": menu["next_step"],
        "available_options": menu["options"],
        "booking_data": menu.get("booking_data")
    }
