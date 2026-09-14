"""
AgriSetu Web - FastAPI Core Gateway & Unified Service
SIH 2026 | PS 26032 | Ministry of Consumer Affairs, Food & Public Distribution (DoCA)
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import HOST, PORT, ALLOWED_ORIGINS, FRONTEND_DIR, GENERATED_JFORMS_DIR
from .database import init_db_and_seed, SessionLocal, Mandi, Farmer, SlotBooking
from .routers.farmer_router import farmer_router
from .routers.slot_router import slot_router
from .routers.gate_router import gate_router
from .routers.weighbridge_router import weighbridge_router
from .routers.jform_router import jform_router
from .routers.dbt_router import dbt_router
from .routers.warroom_router import warroom_router
from .routers.citizen_router import citizen_router
from .routers.ws_router import ws_router
from .routers.hierarchy_router import hierarchy_router
from .routers.officer_router import officer_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Ensure DB tables and baseline seed data exist
    init_db_and_seed()
    yield
    # Shutdown: cleanup if needed

app = FastAPI(
    title="AgriSetu v5 - Multi-Role Cyber Grid & Pan-India Planning System",
    description="Smart Automated Procurement Queue Platform with Multi-Role Separation, All-India State Hierarchy, Officer Roster, 1800 IVR Dialer in 20 Languages, and 5-Stage PFMS DBT.",
    version="5.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register REST & WebSocket API Routers
app.include_router(farmer_router)
app.include_router(slot_router)
app.include_router(gate_router)
app.include_router(weighbridge_router)
app.include_router(jform_router)
app.include_router(dbt_router)
app.include_router(warroom_router)
app.include_router(citizen_router)
app.include_router(hierarchy_router)
app.include_router(officer_router)
app.include_router(ws_router)

# Health Endpoint
@app.get("/api/v1/health", tags=["Health"])
def health_check():
    db = SessionLocal()
    try:
        mandis_count = db.query(Mandi).count()
        farmers_count = db.query(Farmer).count()
        bookings_count = db.query(SlotBooking).count()
    finally:
        db.close()

    return {
        "status": "HEALTHY",
        "service": "AgriSetu v5 All-India Multi-Role Cyber Grid",
        "version": "5.0.0",
        "port": PORT,
        "database": "SQLite 3 (WAL mode active)",
        "active_mandis": mandis_count,
        "registered_farmers": farmers_count,
        "active_bookings": bookings_count,
        "features": {
            "kendall_mmc": "ONLINE",
            "bhulekh_sentinel_14state": "ONLINE",
            "rs232_telemetry_com3": "EMULATED",
            "sha256_form_j_sealer": "ONLINE",
            "pfms_dbt_state_machine": "ONLINE",
            "threejs_3d_yard_twin": "MOUNTED",
            "leaflet_national_radar": "MOUNTED"
        }
    }

# Serve Generated Form-J PDFs statically
app.mount("/generated_jforms", StaticFiles(directory=str(GENERATED_JFORMS_DIR)), name="generated_jforms")

# Mount Single-Port Frontend SPA (Zero-build HTML5/JS/CSS)
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    print(f"[*] Starting AgriSetu Web on http://{HOST}:{PORT}...")
    uvicorn.run("backend.main:app", host=HOST, port=PORT, reload=True)
