"""
Kendall M/M/c Queuing Engine with Erlang-C Delay Probability
SIH 2026 | PS 26032 | Department of Consumer Affairs (DoCA)
"""
import math
from datetime import datetime, date, timedelta
from typing import Dict, Any, Tuple, Optional, List

class KendallMMCQueue:
    @staticmethod
    def calculate_p0(c: int, rho: float, a: float) -> float:
        """Calculate system empty probability P0."""
        if rho >= 1.0:
            rho = 0.98
        sum_terms = sum((a ** n) / math.factorial(n) for n in range(c))
        c_term = (a ** c) / (math.factorial(c) * (1.0 - rho))
        return 1.0 / (sum_terms + c_term)

    @classmethod
    def erlang_c(cls, c: int, rho: float, a: float) -> float:
        """Calculate Erlang-C delay probability C(c, a)."""
        if rho >= 1.0:
            rho = 0.98
        p0 = cls.calculate_p0(c, rho, a)
        c_term = (a ** c) / (math.factorial(c) * (1.0 - rho))
        return min(max(c_term * p0, 0.0), 1.0)

    @classmethod
    def compute_queue_metrics(
        cls,
        arrival_rate_lambda: float,
        service_rate_mu_per_lane: float,
        operational_lanes_c: int,
        active_in_queue: int = 0
    ) -> Dict[str, Any]:
        """Compute full stochastic metrics for APMC mandi weighbridge yard."""
        c = max(operational_lanes_c, 1)
        mu = max(service_rate_mu_per_lane, 0.1)
        lam = max(arrival_rate_lambda, 0.0)

        a = lam / mu
        rho = a / c

        if rho >= 1.0:
            is_unstable = True
            rho_calc = 0.98
        else:
            is_unstable = False
            rho_calc = rho

        prob_wait = cls.erlang_c(c, rho_calc, a)
        denom = c * mu - lam

        if denom > 0:
            wq_hours = prob_wait / denom
        else:
            lq = (prob_wait * rho_calc) / (1.0 - rho_calc)
            wq_hours = lq / lam if lam > 0 else 0.0

        wq_minutes = wq_hours * 60.0
        ws_hours = wq_hours + (1.0 / mu)
        ws_minutes = ws_hours * 60.0
        lq = lam * wq_hours
        l = lam * ws_hours

        headway_minutes = (active_in_queue / (c * mu)) * 60.0 if (c * mu) > 0 else 10.0
        dynamic_wait_minutes = round(max(0.4 * wq_minutes + 0.6 * headway_minutes, 5.0), 1)

        if rho >= 0.90:
            congestion_class = "SEVERELY_CONGESTED"
        elif rho >= 0.80:
            congestion_class = "CONGESTED"
        elif rho >= 0.50:
            congestion_class = "OPTIMAL"
        else:
            congestion_class = "LOW_UTILIZATION"

        return {
            "arrival_rate_lambda": round(lam, 2),
            "service_rate_mu": round(mu, 2),
            "operational_lanes_c": c,
            "offered_load_erlangs_a": round(a, 3),
            "server_utilization_rho": round(rho, 3),
            "is_unstable": is_unstable,
            "probability_of_waiting": round(prob_wait, 4),
            "expected_queue_length_lq": round(lq, 2),
            "expected_system_vehicles_l": round(l, 2),
            "expected_wait_minutes_wq": round(wq_minutes, 1),
            "expected_system_minutes_w": round(ws_minutes, 1),
            "dynamic_wait_minutes": dynamic_wait_minutes,
            "congestion_classification": congestion_class,
            "active_in_queue": active_in_queue
        }


class DynamicArrivalWindow:
    TOLERANCE_MINUTES = 45

    @classmethod
    def parse_window(cls, slot_window: str, target_date: date) -> Tuple[datetime, datetime]:
        parts = slot_window.split("-")
        start_time = datetime.strptime(parts[0].strip(), "%H:%M").time()
        end_time = datetime.strptime(parts[1].strip(), "%H:%M").time()
        start_dt = datetime.combine(target_date, start_time)
        end_dt = datetime.combine(target_date, end_time)
        return start_dt, end_dt

    @classmethod
    def get_tolerance_bounds(cls, slot_window: str, target_date: date) -> Dict[str, Any]:
        start_dt, end_dt = cls.parse_window(slot_window, target_date)
        early_bound = start_dt - timedelta(minutes=cls.TOLERANCE_MINUTES)
        late_bound = end_dt + timedelta(minutes=cls.TOLERANCE_MINUTES)
        return {
            "slot_start": start_dt,
            "slot_end": end_dt,
            "early_tolerance_bound": early_bound,
            "late_tolerance_bound": late_bound,
            "tolerance_minutes": cls.TOLERANCE_MINUTES
        }

    @classmethod
    def validate_arrival(cls, slot_window: str, target_date: date, arrival_dt: datetime) -> Dict[str, Any]:
        bounds = cls.get_tolerance_bounds(slot_window, target_date)
        start_dt = bounds["slot_start"]
        end_dt = bounds["slot_end"]
        early_bound = bounds["early_tolerance_bound"]
        late_bound = bounds["late_tolerance_bound"]

        if start_dt <= arrival_dt <= end_dt:
            status = "ON_TIME"
            is_valid = True
            minutes_diff = 0.0
            msg = "Vehicle arrived precisely within official slot window."
        elif early_bound <= arrival_dt < start_dt:
            status = "EARLY_WITHIN_TOLERANCE"
            is_valid = True
            minutes_diff = -round((start_dt - arrival_dt).total_seconds() / 60.0, 1)
            msg = f"Early arrival by {abs(minutes_diff)} min; permitted within ±45m tolerance."
        elif end_dt < arrival_dt <= late_bound:
            status = "LATE_WITHIN_TOLERANCE"
            is_valid = True
            minutes_diff = round((arrival_dt - end_dt).total_seconds() / 60.0, 1)
            msg = f"Late arrival by {minutes_diff} min; admitted under dynamic grace buffer."
        elif arrival_dt < early_bound:
            status = "TOO_EARLY"
            is_valid = False
            minutes_diff = -round((start_dt - arrival_dt).total_seconds() / 60.0, 1)
            msg = f"Arrived {abs(minutes_diff)} min early; please wait in designated holding bay."
        else:
            status = "EXPIRED"
            is_valid = False
            minutes_diff = round((arrival_dt - late_bound).total_seconds() / 60.0, 1)
            msg = f"Slot expired by {minutes_diff} min; requires supervisor clearance."

        return {
            "is_valid": is_valid,
            "tolerance_status": status,
            "minutes_from_window": minutes_diff,
            "slot_start": start_dt.strftime("%H:%M"),
            "slot_end": end_dt.strftime("%H:%M"),
            "arrival_time": arrival_dt.strftime("%H:%M:%S"),
            "message": msg
        }
