"""
Haversine Dynamic Geospatial Load Balancer
Sub-25 km Great-Circle APMC Clustering & Congestion Rerouting
"""
import math
from typing import Dict, Any, List, Optional, Tuple

class HaversineLoadBalancer:
    EARTH_RADIUS_KM = 6371.0
    CONGESTION_THRESHOLD_RHO = 0.85
    DEFAULT_RADIUS_KM = 25.0

    @classmethod
    def haversine_distance(cls, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Great-circle distance in kilometers using spherical trigonometry."""
        phi1 = math.radians(lat1)
        phi2 = math.radians(lat2)
        delta_phi = math.radians(lat2 - lat1)
        delta_lambda = math.radians(lon2 - lon1)

        a = (
            math.sin(delta_phi / 2.0) ** 2
            + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
        )
        c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
        return round(cls.EARTH_RADIUS_KM * c, 2)

    @classmethod
    def evaluate_and_balance(
        cls,
        target_mandi: Dict[str, Any],
        candidate_mandis: List[Dict[str, Any]],
        radius_km: float = 25.0
    ) -> Dict[str, Any]:
        """Check target mandi congestion and recommend lower-wait alternate within radius."""
        target_rho = target_mandi.get("utilization_rho", 0.6)
        target_wait = target_mandi.get("estimated_wait_minutes", 20.0)

        if target_rho < cls.CONGESTION_THRESHOLD_RHO:
            return {
                "rerouted": False,
                "selected_mandi": target_mandi,
                "reason": "Target mandi operating below congestion threshold (rho < 0.85)."
            }

        t_lat = target_mandi.get("latitude", 0.0)
        t_lon = target_mandi.get("longitude", 0.0)

        viable = []
        for cand in candidate_mandis:
            if cand.get("mandi_id") == target_mandi.get("mandi_id"):
                continue
            dist = cls.haversine_distance(t_lat, t_lon, cand.get("latitude", 0.0), cand.get("longitude", 0.0))
            cand_rho = cand.get("utilization_rho", 0.5)
            cand_wait = cand.get("estimated_wait_minutes", 15.0)

            if dist <= radius_km and cand_rho < cls.CONGESTION_THRESHOLD_RHO and cand_wait < target_wait:
                viable.append({**cand, "distance_km": dist})

        if not viable:
            return {
                "rerouted": False,
                "selected_mandi": target_mandi,
                "reason": "Target congested, but no candidate within 25km with lower wait time."
            }

        viable.sort(key=lambda x: (x.get("estimated_wait_minutes", 999), x.get("distance_km", 999)))
        best = viable[0]

        return {
            "rerouted": True,
            "original_mandi_id": target_mandi.get("mandi_id"),
            "original_mandi_name": target_mandi.get("name"),
            "selected_mandi": best,
            "alternate_mandi_id": best.get("mandi_id"),
            "alternate_mandi_name": best.get("name"),
            "distance_km": best.get("distance_km"),
            "saved_wait_minutes": round(target_wait - best.get("estimated_wait_minutes", 10.0), 1),
            "reason": f"Target mandi congested (rho={target_rho:.2f}). Re-routed to {best.get('name')} ({best.get('distance_km')}km away) saving {round(target_wait - best.get('estimated_wait_minutes',10),1)}m wait."
        }
