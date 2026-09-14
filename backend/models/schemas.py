"""
Pydantic Data Models & Validation Schemas for AgriSetu Web
"""
from typing import Optional, List, Dict, Any
from datetime import date, datetime
from pydantic import BaseModel, Field

# --- Farmer & Registration Schemas ---
class FarmerRegisterRequest(BaseModel):
    farmer_name: str = Field(..., min_length=2, max_length=100)
    aadhaar_no: str = Field(..., min_length=12, max_length=12)
    mobile_no: str = Field(..., min_length=10, max_length=15)
    state: str = Field(default="Haryana")
    district: str = Field(default="Karnal")
    village: Optional[str] = Field(default=None)
    khasra_no: str = Field(..., min_length=5, max_length=50)
    land_acres: float = Field(..., gt=0)
    crop_type: str = Field(default="wheat")
    bank_account_no: str = Field(..., min_length=8, max_length=30)
    ifsc_code: str = Field(..., min_length=11, max_length=11)
    bank_name: str = Field(default="State Bank of India")

class FarmerResponse(BaseModel):
    id: int
    farmer_id: str
    name: str
    mobile: str
    state: str
    district: str
    khasra_id: str
    total_land_acres: float
    crop_type: str
    yield_cap_quintals: float
    created_at: datetime

# --- Slot Booking Schemas ---
class SlotBookRequest(BaseModel):
    farmer_id: str = Field(..., min_length=3)
    crop_type: str = Field(default="wheat")
    quantity_quintals: float = Field(..., gt=0)
    preferred_mandi_id: str = Field(...)
    preferred_date: Optional[str] = Field(default=None)
    vehicle_type: str = Field(default="tractor")
    num_bags: int = Field(default=50, gt=0)

class SlotBookResponse(BaseModel):
    success: bool
    token_no: str
    queue_position: int
    slot_window: str
    arrival_date: str
    tolerance_window: str
    allocated_mandi_id: str
    allocated_mandi_name: str
    rerouted_from_mandi: Optional[str] = None
    reroute_reason: Optional[str] = None
    headway_minutes: float
    estimated_wait_minutes: float
    msp_rate: float
    estimated_payout_inr: float
    yield_cap_quintals: float
    message: str

# --- Mandi Gate Schemas ---
class GateArriveRequest(BaseModel):
    token_no: str = Field(...)
    mandi_id: str = Field(...)
    gate_officer_id: str = Field(default="OFF-GATE-001")
    vehicle_number: Optional[str] = Field(default="HR-05-AB-1234")
    arrival_method: str = Field(default="GEOFENCE_AUTO")

class GateArriveResponse(BaseModel):
    success: bool
    token_no: str
    status: str
    arrival_time: str
    tolerance_status: str
    minutes_from_window: float
    boom_barrier_command: str
    queue_position: int
    estimated_wait_minutes: float
    message: str

# --- Weighbridge Schemas ---
class WeighbridgeProcessRequest(BaseModel):
    token_no: str = Field(...)
    mandi_id: str = Field(...)
    scale_officer_id: str = Field(default="OFF-SCALE-001")
    gross_weight_kg: float = Field(..., gt=0)
    tare_weight_kg: float = Field(..., ge=0)
    moisture_pct: float = Field(..., ge=0, le=100)
    faq_grade: Optional[str] = Field(default="A")
    weighbridge_id: str = Field(default="WB-RS232-01")
    moisture_sensor_id: str = Field(default="MS-RS232-02")

class WeighbridgeProcessResponse(BaseModel):
    success: bool
    token_no: str
    gross_weight_kg: float
    tare_weight_kg: float
    raw_net_weight_kg: float
    moisture_pct: float
    faq_grade: str
    moisture_deduction_kg: float
    final_net_weight_kg: float
    final_net_quintals: float
    msp_rate: float
    total_payable_inr: float
    is_rejected: bool
    rejection_reason: Optional[str] = None
    serial_frame_gross: str
    serial_frame_tare: str
    message: str

# --- Form-J Schemas ---
class JFormGenerateRequest(BaseModel):
    officer_remarks: Optional[str] = Field(default="Lot inspected and cleared under FAQ specifications.")
    digital_signature_id: str = Field(default="SIG-OFF-2026-9812")

class JFormResponse(BaseModel):
    success: bool
    form_serial_no: str
    token_no: str
    farmer_name: str
    khasra_no: str
    crop_type: str
    final_quintals: float
    msp_rate: float
    total_payout_inr: float
    sha256_hash: str
    qr_payload: str
    pdf_url: str
    dbt_status: str
    message: str

# --- PFMS DBT Schemas ---
class DBTTrackResponse(BaseModel):
    token_no: str
    farmer_name: str
    bank_name: str
    bank_account_masked: str
    bank_ifsc: str
    amount_inr: float
    current_stage: str
    stage_index: int
    total_stages: int
    utr_number: Optional[str] = None
    pfms_batch_no: Optional[str] = None
    stages_timeline: List[Dict[str, Any]]
    is_settled: bool

# --- Citizen Chat/IVR Schemas ---
class WhatsAppWebhookRequest(BaseModel):
    from_number: str
    body: str
    message_type: str = "text"

class IVRInputRequest(BaseModel):
    call_id: str
    caller_phone: str
    digits_pressed: str
    state_step: str = "START"
    language: Optional[str] = "hi-IN"
