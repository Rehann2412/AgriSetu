"""
AgriSetu Web - Central Configuration Module
SIH 2026 | PS 26032 | Ministry of Consumer Affairs (DoCA)
"""
import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
FRONTEND_DIR = PROJECT_ROOT / "public" if (PROJECT_ROOT / "public").exists() else PROJECT_ROOT / "frontend"

# Serverless environment (Vercel) uses writable /tmp directory
if os.environ.get("VERCEL"):
    GENERATED_JFORMS_DIR = Path("/tmp") / "generated_jforms"
    DB_PATH = Path("/tmp") / "agrisetu_v5.db"
else:
    GENERATED_JFORMS_DIR = BACKEND_DIR / "generated_jforms"
    DB_NAME = "agrisetu_v5.db"
    DB_PATH = BACKEND_DIR / DB_NAME

GENERATED_JFORMS_DIR.mkdir(parents=True, exist_ok=True)

# Dedicated Network Port for AgriSetu v5 (Default 8006)
HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", 8006))

DATABASE_URL = f"sqlite:///{DB_PATH.as_posix()}"

ALLOWED_ORIGINS = [
    "http://localhost:8006",
    "http://127.0.0.1:8006",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "*",
]

# Government of India MSP Rates (2026 Procurement Season - INR per Quintal)
MSP_RATES = {
    "wheat": 2275.0,
    "paddy": 2320.0,
    "paddy_grade_a": 2340.0,
    "mustard": 5650.0,
    "cotton": 7121.0,
    "maize": 2090.0,
    "bajra": 2500.0,
    "chilli": 8000.0,
    "soybean": 4892.0,
    "gram": 5440.0,
    "tur": 7550.0,
}

MAX_MOISTURE_FAQ_PCT = 12.0
MAX_MOISTURE_REJECT_PCT = 14.0
ARRIVAL_TOLERANCE_MINUTES = 45
CONGESTION_THRESHOLD_RHO = 0.85
HAVERSINE_RADIUS_KM = 25.0
GEOFENCE_RADIUS_METERS = 45.0

ENABLE_WHATSAPP_SIM = True
ENABLE_IVR_SIM = True
ENABLE_3D_TWIN = True
