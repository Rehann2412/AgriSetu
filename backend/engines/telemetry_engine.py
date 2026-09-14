"""
Industrial IoT Weighbridge & NIR Moisture Assay Telemetry Engine
Dual RS-232 Gross/Tare Telemetry Frames + FCI/DoCA Moisture Dockage Norms
"""
from typing import Dict, Any
from ..config import MSP_RATES, MAX_MOISTURE_FAQ_PCT, MAX_MOISTURE_REJECT_PCT

class TelemetryEngine:
    @staticmethod
    def format_rs232_frame(device_id: str, reading_type: str, value_kg: float) -> str:
        """Industrial RS-232 telemetry ASCII string."""
        sign = "+" if value_kg >= 0 else "-"
        return f"\x02{device_id}:ST,{reading_type},{sign}{abs(value_kg):09.2f}kg\r\n"

    @classmethod
    def calculate_weights_and_deductions(
        cls,
        gross_weight_kg: float,
        tare_weight_kg: float,
        moisture_pct: float,
        crop_type: str = "wheat",
        custom_msp_rate: float = None
    ) -> Dict[str, Any]:
        """Compute Gross minus Tare, moisture assay dockage, and MSP net payables."""
        raw_net_kg = round(max(gross_weight_kg - tare_weight_kg, 0.0), 2)
        msp_rate = custom_msp_rate if custom_msp_rate else MSP_RATES.get(crop_type.lower(), 2275.0)

        if moisture_pct > MAX_MOISTURE_REJECT_PCT:
            is_rejected = True
            faq_grade = "REJECTED"
            deduction_kg = 0.0
            final_net_kg = 0.0
            rejection_msg = f"Moisture {moisture_pct:.1f}% exceeds statutory FCI limit of {MAX_MOISTURE_REJECT_PCT:.1f}%. Lot diverted to Sun-Dry Buffer Yard."
        elif moisture_pct > MAX_MOISTURE_FAQ_PCT:
            is_rejected = False
            faq_grade = "B"
            excess_pct = moisture_pct - MAX_MOISTURE_FAQ_PCT
            deduction_kg = round(raw_net_kg * (excess_pct / 100.0), 2)
            final_net_kg = round(max(raw_net_kg - deduction_kg, 0.0), 2)
            rejection_msg = None
        else:
            is_rejected = False
            faq_grade = "A"
            deduction_kg = 0.0
            final_net_kg = raw_net_kg
            rejection_msg = None

        final_quintals = round(final_net_kg / 100.0, 4)
        total_payable_inr = round(final_quintals * msp_rate, 2)

        gross_frame = cls.format_rs232_frame("WB-01", "GS", gross_weight_kg)
        tare_frame = cls.format_rs232_frame("WB-01", "TR", tare_weight_kg)

        return {
            "gross_weight_kg": gross_weight_kg,
            "tare_weight_kg": tare_weight_kg,
            "raw_net_weight_kg": raw_net_kg,
            "moisture_pct": moisture_pct,
            "faq_grade": faq_grade,
            "deduction_kg": deduction_kg,
            "final_net_weight_kg": final_net_kg,
            "final_net_quintals": final_quintals,
            "msp_rate": msp_rate,
            "total_payable_inr": total_payable_inr,
            "is_rejected": is_rejected,
            "rejection_reason": rejection_msg,
            "serial_frame_gross": gross_frame,
            "serial_frame_tare": tare_frame
        }
