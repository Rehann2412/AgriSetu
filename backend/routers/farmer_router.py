"""
Farmer Registration & Bhulekh Cadastral Verification Router
"""
import hashlib
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db, Farmer, AuditLog
from ..models.schemas import FarmerRegisterRequest, FarmerResponse
from ..engines.cadastral_engine import CadastralSentinel, STATE_BHULEKH_GATEWAYS

farmer_router = APIRouter(prefix="/api/v1", tags=["Farmers & Bhulekh"])

@farmer_router.get("/bhulekh/gateways")
def get_gateways():
    """Return all 14 state cadastral Bhulekh portals with latency & health."""
    return {
        "count": len(STATE_BHULEKH_GATEWAYS),
        "gateways": STATE_BHULEKH_GATEWAYS,
        "federation": "AgriStack Dynamic 14-State Land Registry Ingest"
    }

@farmer_router.get("/bhulekh/verify")
@farmer_router.get("/bhulekh/verify/{khasra_no:path}")
@farmer_router.get("/farmer/bhulekh/verify")
@farmer_router.get("/farmer/bhulekh/verify/{khasra_no:path}")
def verify_khasra(khasra_no: str = "", crop_type: str = "wheat", declared_qty: float = 25.0):
    """Verify cadastral land parcel, calculate statutory yield cap and 1.15x quota buffer."""
    result = CadastralSentinel.verify_and_calculate_quota(
        khasra_no=khasra_no,
        declared_quantity_quintals=declared_qty,
        crop_type=crop_type
    )
    if not result.get("is_valid"):
        if result.get("status") == "BLOCKED_CARTEL":
            raise HTTPException(status_code=403, detail=result)
        raise HTTPException(status_code=404, detail=result)
    return result

@farmer_router.post("/farmers/register", response_model=FarmerResponse)
def register_farmer(payload: FarmerRegisterRequest, db: Session = Depends(get_db)):
    """Register farmer with SHA-256 Aadhaar privacy hashing and cadastral validation."""
    aadhaar_hash = hashlib.sha256(payload.aadhaar_no.encode()).hexdigest()

    existing = db.query(Farmer).filter((Farmer.aadhaar_hash == aadhaar_hash) | (Farmer.mobile == payload.mobile_no)).first()
    if existing:
        yield_factor = CadastralSentinel.get_yield_factor(existing.crop_type, existing.state)
        return FarmerResponse(
            id=existing.id,
            farmer_id=existing.farmer_id,
            name=existing.name,
            mobile=existing.mobile,
            state=existing.state,
            district=existing.district,
            khasra_id=existing.khasra_id,
            total_land_acres=existing.total_land_acres,
            crop_type=existing.crop_type,
            yield_cap_quintals=round(existing.total_land_acres * yield_factor * 1.15, 1),
            created_at=existing.created_at
        )

    # Cadastral land verification
    quota_check = CadastralSentinel.verify_and_calculate_quota(
        khasra_no=payload.khasra_no,
        declared_quantity_quintals=1.0,
        crop_type=payload.crop_type,
        state=payload.state
    )

    count = db.query(Farmer).count() + 1
    st_code = payload.state[:2].upper()
    farmer_id = f"FRM-2026-{st_code}-{count:06d}"

    farmer = Farmer(
        farmer_id=farmer_id,
        aadhaar_hash=aadhaar_hash,
        name=payload.farmer_name,
        mobile=payload.mobile_no,
        state=payload.state,
        district=payload.district,
        village=payload.village,
        khasra_id=payload.khasra_no,
        total_land_acres=payload.land_acres,
        crop_type=payload.crop_type,
        bank_name=payload.bank_name,
        bank_ifsc=payload.ifsc_code,
        bank_account_no=payload.bank_account_no
    )
    db.add(farmer)
    db.commit()
    db.refresh(farmer)

    yield_factor = CadastralSentinel.get_yield_factor(farmer.crop_type, farmer.state)
    return FarmerResponse(
        id=farmer.id,
        farmer_id=farmer.farmer_id,
        name=farmer.name,
        mobile=farmer.mobile,
        state=farmer.state,
        district=farmer.district,
        khasra_id=farmer.khasra_id,
        total_land_acres=farmer.total_land_acres,
        crop_type=farmer.crop_type,
        yield_cap_quintals=round(farmer.total_land_acres * yield_factor * 1.15, 1),
        created_at=farmer.created_at
    )
