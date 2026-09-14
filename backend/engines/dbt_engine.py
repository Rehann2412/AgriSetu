"""
5-Stage PFMS Direct Benefit Transfer (DBT) Payment State Machine
Public Financial Management System & NPCI Aadhaar Payment Bridge (APBS) Clearing
"""
import random
from typing import Dict, Any, List, Tuple, Optional

class PBTEngine:
    STAGES = [
        {"key": "SANCTIONED", "name": "Sanction Order Created", "sla": "< 5 min", "desc": "Weighment completed, Form-J issued with cryptographic seal."},
        {"key": "PFMS_VALIDATED", "name": "PFMS Batch Validation", "sla": "< 2 hours", "desc": "Beneficiary Aadhaar-IFSC cross-validated via PFMS gateway."},
        {"key": "APBS_ROUTED", "name": "NPCI / APBS Routing", "sla": "< 6 hours", "desc": "Clearing instruction dispatched to Reserve Bank of India / NPCI."},
        {"key": "BANK_CREDITED", "name": "Credited to Farmer Account", "sla": "< 24 hours", "desc": "12-digit statutory UTR allocated by beneficiary bank."},
        {"key": "VERIFIED", "name": "Farmer SMS Confirmation", "sla": "Instant", "desc": "Direct multilingual SMS delivered; ledger sealed for CAG audit."}
    ]
    STAGE_KEYS = [s["key"] for s in STAGES]

    @staticmethod
    def generate_utr() -> str:
        """12-digit Indian banking UTR reference."""
        return f"PFMS2026{random.randint(10000000, 99999999)}"

    @staticmethod
    def generate_batch(state_code: str = "HR") -> str:
        return f"PFMS-2026-{state_code.upper()}-{random.randint(100000, 999999)}"

    @classmethod
    def get_stage_index(cls, stage_key: str) -> int:
        try:
            return cls.STAGE_KEYS.index(stage_key)
        except ValueError:
            return 0

    @classmethod
    def get_timeline(cls, current_stage: str, utr_number: str = None) -> List[Dict[str, Any]]:
        curr_idx = cls.get_stage_index(current_stage)
        timeline = []
        for i, s in enumerate(cls.STAGES):
            timeline.append({
                "stage_key": s["key"],
                "stage_name": s["name"],
                "sla": s["sla"],
                "description": s["desc"],
                "is_completed": i <= curr_idx,
                "is_current": i == curr_idx,
                "utr": utr_number if (s["key"] == "BANK_CREDITED" and i <= curr_idx) else None
            })
        return timeline

    @classmethod
    def advance_stage(cls, current_stage: str) -> Tuple[str, Optional[str]]:
        """Advance transaction to next stage in state machine."""
        curr_idx = cls.get_stage_index(current_stage)
        if curr_idx < len(cls.STAGE_KEYS) - 1:
            next_stage = cls.STAGE_KEYS[curr_idx + 1]
            utr = cls.generate_utr() if next_stage in ["BANK_CREDITED", "VERIFIED"] else None
            return next_stage, utr
        return current_stage, None
