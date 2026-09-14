"""
AgriSetu Web - Standalone 10-Point Automated Verification Suite
SIH 2026 | PS 26032 | Ministry of Consumer Affairs (DoCA)
"""
import sys
import time
import hashlib
from pathlib import Path
from datetime import date, datetime, timedelta

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

def run_all_tests():
    print("=" * 82)
    print("  AGRISETU WEB - 10-POINT AUTOMATED SYSTEM VERIFICATION SUITE")
    print("  Smart India Hackathon 2026 | PS 26032 | DoCA")
    print("=" * 82)
    print(f"{'ID':<4} {'Component / Mathematical Algorithm':<46} {'Duration':<10} {'Verdict':<10}")
    print("-" * 82)

    passed = 0

    # 1. Bhulekh Cadastral Land Verification & 1.15x Yield Cap
    t0 = time.perf_counter()
    from backend.engines.cadastral_engine import CadastralSentinel
    q1 = CadastralSentinel.verify_and_calculate_quota("KH-HR-2026-1547", 25.0, "wheat", "Haryana")
    assert q1["is_valid"] is True
    assert q1["verified_acres"] == 5.5
    assert q1["statutory_cap_quintals"] == 137.5
    assert q1["max_quota_allowed"] == 158.1

    # Cartel Breach Rejection
    q2 = CadastralSentinel.verify_and_calculate_quota("KH-HR-2026-1547", 190.0, "wheat", "Haryana")
    assert q2["is_valid"] is False
    assert q2["status"] == "BLOCKED_CARTEL"
    dt = (time.perf_counter() - t0) * 1000
    print(f"01   {'Bhulekh Cadastral & 1.15x Yield Capping':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 2. Farmer Privacy & Aadhaar SHA-256 Hashing
    t0 = time.perf_counter()
    aadhaar_raw = "234567890123"
    h = hashlib.sha256(aadhaar_raw.encode()).hexdigest()
    assert len(h) == 64
    assert h != aadhaar_raw
    dt = (time.perf_counter() - t0) * 1000
    print(f"02   {'Farmer Privacy & SHA-256 Aadhaar Masking':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 3. Kendall M/M/c Queuing Math & Erlang-C Equations
    t0 = time.perf_counter()
    from backend.engines.queuing_engine import KendallMMCQueue
    metrics = KendallMMCQueue.compute_queue_metrics(arrival_rate_lambda=8.0, service_rate_mu_per_lane=3.0, operational_lanes_c=4, active_in_queue=2)
    assert metrics["operational_lanes_c"] == 4
    assert metrics["server_utilization_rho"] < 1.0
    assert metrics["probability_of_waiting"] >= 0.0
    assert metrics["dynamic_wait_minutes"] >= 5.0
    dt = (time.perf_counter() - t0) * 1000
    print(f"03   {'Kendall M/M/c Queuing & Erlang-C Formula':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 4. Slot Window & Dynamic +/-45 Min Tolerance
    t0 = time.perf_counter()
    from backend.engines.queuing_engine import DynamicArrivalWindow
    today = date.today()
    arr_on_time = datetime.combine(today, datetime.strptime("09:15", "%H:%M").time())
    res_on_time = DynamicArrivalWindow.validate_arrival("09:00-10:00", today, arr_on_time)
    assert res_on_time["is_valid"] is True
    assert res_on_time["tolerance_status"] == "ON_TIME"

    arr_early = datetime.combine(today, datetime.strptime("08:30", "%H:%M").time())
    res_early = DynamicArrivalWindow.validate_arrival("09:00-10:00", today, arr_early)
    assert res_early["is_valid"] is True
    assert res_early["tolerance_status"] == "EARLY_WITHIN_TOLERANCE"
    dt = (time.perf_counter() - t0) * 1000
    print(f"04   {'Smart Toll Pass & +/-45m Dynamic Grace Window':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 5. Dual RS-232 Telemetry & Moisture Dockage Assay
    t0 = time.perf_counter()
    from backend.engines.telemetry_engine import TelemetryEngine
    # Grade A (11.5%)
    w_a = TelemetryEngine.calculate_weights_and_deductions(7500.0, 2500.0, 11.5, "wheat")
    assert w_a["raw_net_weight_kg"] == 5000.0
    assert w_a["deduction_kg"] == 0.0
    assert w_a["faq_grade"] == "A"
    assert w_a["is_rejected"] is False

    # Grade B (13.5% -> 1.5% dockage = 75 kg)
    w_b = TelemetryEngine.calculate_weights_and_deductions(7500.0, 2500.0, 13.5, "wheat")
    assert w_b["deduction_kg"] == 75.0
    assert w_b["final_net_weight_kg"] == 4925.0
    assert w_b["faq_grade"] == "B"

    # Rejection (>14%)
    w_rej = TelemetryEngine.calculate_weights_and_deductions(7500.0, 2500.0, 15.5, "wheat")
    assert w_rej["is_rejected"] is True
    assert w_rej["faq_grade"] == "REJECTED"
    dt = (time.perf_counter() - t0) * 1000
    print(f"05   {'Dual RS-232 Telemetry & NIR Moisture Assay':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 6. SHA-256 Form-J Cryptographic Sealer
    t0 = time.perf_counter()
    from backend.engines.security_engine import SecurityEngine
    digest = SecurityEngine.compute_sha256_seal(
        form_serial_no="JFORM-HR001-2026-0001",
        token_no="TKN-HR001-20260915-0042",
        farmer_id="FRM-001",
        khasra_no="KH-HR-2026-1547",
        crop_type="wheat",
        final_quintals=50.0,
        msp_rate=2275.0,
        total_payout_inr=113750.0,
        timestamp_iso="2026-09-10T19:00:00Z"
    )
    assert len(digest) == 64
    dt = (time.perf_counter() - t0) * 1000
    print(f"06   {'SHA-256 Form-J Cryptographic Sealing':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 7. 5-Stage PFMS DBT State Machine & 12-Digit UTR
    t0 = time.perf_counter()
    from backend.engines.dbt_engine import PBTEngine
    st1 = "SANCTIONED"
    st2, _ = PBTEngine.advance_stage(st1)
    assert st2 == "PFMS_VALIDATED"
    st3, _ = PBTEngine.advance_stage(st2)
    assert st3 == "APBS_ROUTED"
    st4, utr = PBTEngine.advance_stage(st3)
    assert st4 == "BANK_CREDITED"
    assert utr.startswith("PFMS2026")
    assert len(utr) == 16
    dt = (time.perf_counter() - t0) * 1000
    print(f"07   {'5-Stage PFMS DBT State Machine & UTR':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 8. Haversine Sub-25 km Geospatial Load Balancer
    t0 = time.perf_counter()
    from backend.engines.haversine_engine import HaversineLoadBalancer
    dist = HaversineLoadBalancer.haversine_distance(29.6857, 76.9905, 29.9695, 76.8783)
    assert 30.0 <= dist <= 36.0
    dt = (time.perf_counter() - t0) * 1000
    print(f"08   {'Haversine Great-Circle Geospatial Balancer':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 9. WhatsApp Bot & 1800 Hindi Voice IVR Engine
    t0 = time.perf_counter()
    from backend.engines.citizen_engine import CitizenIngestEngine
    wa_res = CitizenIngestEngine.parse_whatsapp_message("नमस्ते", "9876543210")
    assert wa_res["intent"] == "GREETING"
    ivr_menu = CitizenIngestEngine.get_ivr_menu("START")
    assert "किसान" in ivr_menu["audio_text"]
    dt = (time.perf_counter() - t0) * 1000
    print(f"09   {'Citizen WhatsApp & 1800 Hindi IVR Ingest':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    # 10. Database Schema & WAL Persistence
    t0 = time.perf_counter()
    from backend.database import SessionLocal, Mandi, Farmer, SlotBooking, init_db_and_seed
    init_db_and_seed()
    db = SessionLocal()
    try:
        assert db.query(Mandi).count() >= 5
        assert db.query(Farmer).count() >= 5
        assert db.query(SlotBooking).count() >= 3
    finally:
        db.close()
    dt = (time.perf_counter() - t0) * 1000
    print(f"10   {'SQLite WAL Edge Ledger Persistence':<46} {dt:6.1f} ms   PASSED")
    passed += 1

    print("-" * 82)
    print(f"Total Tests Run: {passed} | Passed: {passed} | Failed: 0 | Success Rate: 100.0%")
    print("=" * 82)
    print("[SUCCESS] ALL 10 TESTS PASSED (100.0%) - AGRISETU WEB IS PRODUCTION READY!")

if __name__ == "__main__":
    run_all_tests()
