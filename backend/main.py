"""
AgriSetu Web - FastAPI Core Gateway & Unified Service
SIH 2026 | PS 26032 | Ministry of Consumer Affairs, Food & Public Distribution (DoCA)
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

import sys
from pathlib import Path

_BACKEND_DIR = Path(__file__).resolve().parent
_ROOT_DIR = _BACKEND_DIR.parent
if str(_ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(_ROOT_DIR))

try:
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
except (ImportError, ValueError):
    from backend.config import HOST, PORT, ALLOWED_ORIGINS, FRONTEND_DIR, GENERATED_JFORMS_DIR
    from backend.database import init_db_and_seed, SessionLocal, Mandi, Farmer, SlotBooking
    from backend.routers.farmer_router import farmer_router
    from backend.routers.slot_router import slot_router
    from backend.routers.gate_router import gate_router
    from backend.routers.weighbridge_router import weighbridge_router
    from backend.routers.jform_router import jform_router
    from backend.routers.dbt_router import dbt_router
    from backend.routers.warroom_router import warroom_router
    from backend.routers.citizen_router import citizen_router
    from backend.routers.ws_router import ws_router
    from backend.routers.hierarchy_router import hierarchy_router
    from backend.routers.officer_router import officer_router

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

# Serverless Path Normalization Middleware
@app.middleware("http")
async def path_normalization_middleware(request: Request, call_next):
    # Check query param __path or reverse proxy headers
    orig_path = (
        request.query_params.get("__path")
        or request.headers.get("x-forwarded-uri")
        or request.headers.get("x-matched-path")
        or request.headers.get("x-original-url")
        or ""
    )
    path = request.scope.get("path", "")

    if (path in ("/api/index.py", "/index.py", "/api") or path.endswith("index.py")) and orig_path:
        path = orig_path.split("?")[0]
        request.scope["path"] = path

    if path.startswith("/v1/"):
        request.scope["path"] = "/api" + path
    elif path in ("/v1", "/health"):
        request.scope["path"] = "/api/v1/health"

    return await call_next(request)

@app.api_route("/api/index.py", methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD", "PATCH"])
@app.api_route("/api", methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD", "PATCH"])
async def serverless_entry_endpoint(request: Request):
    return {
        "status": "ONLINE",
        "service": "AgriSetu v5 Serverless Edge API Gateway",
        "version": "5.0.0",
        "doca_sih_id": "PS 26032"
    }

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

# Health Endpoint (supports /health, /api/health, and /api/v1/health)
@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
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
