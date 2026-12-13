from typing import Any, Dict, List, Optional
from water_quality.models import WaterTestRecord

CATEGORY_TARGETS: Dict[str, Dict[str, Dict[str, Any]]] = {
    "freshwater": {
        "ph": {"label": "pH", "unit": "pH", "min": 6.5, "max": 7.6, "cmin": 6.0, "cmax": 8.2},
        "temperature": {"label": "Temperature", "unit": "C", "min": 22.0, "max": 27.0, "cmin": 19.0, "cmax": 30.0},
        "ammonia": {"label": "Ammonia", "unit": "ppm", "min": 0.0, "max": 0.02, "cmin": None, "cmax": 0.25},
        "nitrite": {"label": "Nitrite", "unit": "ppm", "min": 0.0, "max": 0.02, "cmin": None, "cmax": 0.25},
        "nitrate": {"label": "Nitrate", "unit": "ppm", "min": 5.0, "max": 30.0, "cmin": None, "cmax": 50.0},
        "alkalinity": {"label": "KH", "unit": "dKH", "min": 2.0, "max": 6.0, "cmin": 0.5, "cmax": 10.0},
        "phosphate": {"label": "Phosphate", "unit": "ppm", "min": 0.1, "max": 1.0, "cmin": None, "cmax": 2.5},
    },
    "saltwater": {
        "ph": {"label": "pH", "unit": "pH", "min": 8.0, "max": 8.4, "cmin": 7.7, "cmax": 8.6},
        "temperature": {"label": "Temperature", "unit": "C", "min": 24.0, "max": 26.5, "cmin": 21.5, "cmax": 28.5},
        "ammonia": {"label": "Ammonia", "unit": "ppm", "min": 0.0, "max": 0.02, "cmin": None, "cmax": 0.15},
        "nitrite": {"label": "Nitrite", "unit": "ppm", "min": 0.0, "max": 0.02, "cmin": None, "cmax": 0.2},
        "nitrate": {"label": "Nitrate", "unit": "ppm", "min": 0.0, "max": 25.0, "cmin": None, "cmax": 45.0},
        "salinity": {"label": "Salinity", "unit": "SG", "min": 1.021, "max": 1.025, "cmin": 1.018, "cmax": 1.028},
        "alkalinity": {"label": "Alkalinity", "unit": "dKH", "min": 7.5, "max": 10.5, "cmin": 6.5, "cmax": 12.0},
        "phosphate": {"label": "Phosphate", "unit": "ppm", "min": 0.02, "max": 0.2, "cmin": None, "cmax": 0.5},
    },
    "reef": {
        "ph": {"label": "pH", "unit": "pH", "min": 8.1, "max": 8.4, "cmin": 7.8, "cmax": 8.55},
        "temperature": {"label": "Temperature", "unit": "C", "min": 24.5, "max": 26.2, "cmin": 23.0, "cmax": 27.5},
        "ammonia": {"label": "Ammonia", "unit": "ppm", "min": 0.0, "max": 0.01, "cmin": None, "cmax": 0.1},
        "nitrite": {"label": "Nitrite", "unit": "ppm", "min": 0.0, "max": 0.01, "cmin": None, "cmax": 0.15},
        "nitrate": {"label": "Nitrate", "unit": "ppm", "min": 2.0, "max": 15.0, "cmin": None, "cmax": 25.0},
        "salinity": {"label": "Salinity", "unit": "SG", "min": 1.025, "max": 1.026, "cmin": 1.023, "cmax": 1.028},
        "alkalinity": {"label": "Alkalinity", "unit": "dKH", "min": 8.0, "max": 9.5, "cmin": 7.0, "cmax": 11.0},
        "calcium": {"label": "Calcium", "unit": "ppm", "min": 400.0, "max": 450.0, "cmin": 360.0, "cmax": 500.0},
        "magnesium": {"label": "Magnesium", "unit": "ppm", "min": 1280.0, "max": 1400.0, "cmin": 1180.0, "cmax": 1500.0},
        "phosphate": {"label": "Phosphate", "unit": "ppm", "min": 0.02, "max": 0.1, "cmin": None, "cmax": 0.25},
    },
}


def to_float(val: Any) -> Optional[float]:
    return None if val is None else float(val)


def normalize_temp_c(val: Optional[float], unit: str) -> Optional[float]:
    if val is None:
        return None
    return (val - 32.0) * (5.0 / 9.0) if unit == "F" else val


def normalize_salinity_sg(val: Optional[float], unit: str) -> Optional[float]:
    if val is None:
        return None
    return 1.0 + val * 0.000754 if unit == "ppt" else val


def evaluate_status(category: str, key: str, value: float) -> str:
    spec = CATEGORY_TARGETS.get(category, CATEGORY_TARGETS["reef"]).get(key)
    if not spec:
        return "optimal"
    cmin = spec.get("cmin")
    cmax = spec.get("cmax")
    if (cmin is not None and value < cmin) or (cmax is not None and value > cmax):
        return "critical"
    if value < spec["min"] or value > spec["max"]:
        return "warning"
    return "optimal"


def compute_aquarium_health_score(aquarium, override_values: Optional[Dict[str, Optional[float]]] = None) -> Dict[str, Any]:
    tests = list(aquarium.water_tests.order_by("tested_at"))
    latest: Optional[WaterTestRecord] = tests[-1] if tests else None
    targets = CATEGORY_TARGETS.get(aquarium.category, CATEGORY_TARGETS["reef"])
    primary_keys = list(targets.keys())
    deductions: List[Dict[str, Any]] = []

    if not latest and not override_values:
        overdue_cnt = aquarium.maintenance_tasks.filter(status="overdue").count()
        eq_service_cnt = aquarium.equipment.filter(status="needs_service").count()
        return {
            "overallScore": 0,
            "grade": "Insufficient Data",
            "dataCompletenessPct": 0,
            "confidence": "insufficient",
            "hasRecordedTests": False,
            "factors": [
                {"key": "chemistry", "label": "Water Chemistry", "score": 0, "maxScore": 45, "status": "insufficient", "detail": "No water tests logged yet."},
                {"key": "stability", "label": "Historical Stability", "score": 0, "maxScore": 20, "status": "insufficient", "detail": "Requires >= 2 tests."},
                {"key": "maintenance", "label": "Maintenance Discipline", "score": 10 if overdue_cnt else 20, "maxScore": 20, "status": "watch" if overdue_cnt else "optimal", "detail": f"{overdue_cnt} overdue task(s)."},
                {"key": "equipment", "label": "Equipment Readiness", "score": 10 if eq_service_cnt else 15, "maxScore": 15, "status": "watch" if eq_service_cnt else "optimal", "detail": f"{eq_service_cnt} unit(s) needing service."},
            ],
            "deductions": [{"category": "Data Availability", "points": 100, "reason": "No water tests exist for this aquarium.", "source": "missing_data"}],
            "summary": "Log at least one water test to compute a verified Aquarium Digital Twin health score.",
        }

    chemistry_score = 45
    recorded_count = 0
    out_of_range = 0

    for key in primary_keys:
        spec = targets[key]
        if override_values is not None and key in override_values:
            val = override_values[key]
        elif latest is not None:
            raw = to_float(getattr(latest, key, None))
            if key == "temperature":
                val = normalize_temp_c(raw, latest.temperature_unit)
            elif key == "salinity":
                val = normalize_salinity_sg(raw, latest.salinity_unit)
            else:
                val = raw
        else:
            val = None

        if val is None:
            chemistry_score = max(0, chemistry_score - 2)
            deductions.append({
                "category": "Missing Parameter",
                "points": 2,
                "reason": f"{spec['label']} was not logged on the latest test.",
                "source": "missing_data",
            })
            continue

        recorded_count += 1
        st = evaluate_status(aquarium.category, key, val)
        if st == "critical":
            penalty = 18 if key in ("ammonia", "nitrite") else 12
            chemistry_score = max(0, chemistry_score - penalty)
            out_of_range += 1
            deductions.append({
                "category": "Critical Reading",
                "points": penalty,
                "reason": f"{spec['label']} at {round(val, 3)} {spec['unit']} breaches critical {aquarium.category} limits.",
                "source": "recorded_test",
            })
        elif st == "warning":
            penalty = 8 if key in ("alkalinity", "salinity", "ph") else 5
            chemistry_score = max(0, chemistry_score - penalty)
            out_of_range += 1
            deductions.append({
                "category": "Outside Target Range",
                "points": penalty,
                "reason": f"{spec['label']} at {round(val, 3)} {spec['unit']} is outside {spec['min']}-{spec['max']} {spec['unit']}.",
                "source": "recorded_test",
            })

    completeness = round((recorded_count / max(1, len(primary_keys))) * 100)

    stability_score = 20
    stability_status = "optimal"
    stability_detail = "All tracked trend slopes within stable tolerances."
    if len(tests) < 2:
        stability_score = 14
        stability_status = "insufficient"
        stability_detail = "Only 1 test recorded; >= 2 tests needed to verify stability."
        deductions.append({"category": "Limited History", "points": 6, "reason": stability_detail, "source": "missing_data"})
    elif latest is not None:
        prev = tests[-2]
        cur_ph = override_values.get("ph") if override_values and "ph" in override_values else to_float(latest.ph)
        prev_ph = to_float(prev.ph)
        if cur_ph is not None and prev_ph is not None and abs(cur_ph - prev_ph) > 0.22:
            stability_score = max(0, stability_score - 7)
            stability_status = "watch"
            deductions.append({"category": "pH Shift", "points": 7, "reason": f"pH shifted by {abs(cur_ph - prev_ph):.2f} vs previous test.", "source": "historical_trend"})
        cur_alk = override_values.get("alkalinity") if override_values and "alkalinity" in override_values else to_float(latest.alkalinity)
        prev_alk = to_float(prev.alkalinity)
        if cur_alk is not None and prev_alk is not None and abs(cur_alk - prev_alk) > 0.8:
            stability_score = max(0, stability_score - 6)
            stability_status = "watch"
            deductions.append({"category": "Alkalinity Drift", "points": 6, "reason": f"Alkalinity changed by {cur_alk - prev_alk:.2f} dKH.", "source": "historical_trend"})
        if stability_status == "watch":
            stability_detail = "Recent test comparison shows measurable parameter drift."

    overdue_tasks = list(aquarium.maintenance_tasks.filter(status="overdue"))
    maintenance_score = 20
    if overdue_tasks:
        pen = min(16, len(overdue_tasks) * 7)
        maintenance_score = max(4, 20 - pen)
        deductions.append({"category": "Overdue Maintenance", "points": pen, "reason": f"{len(overdue_tasks)} overdue task(s) ({overdue_tasks[0].title}).", "source": "maintenance_queue"})

    needs_service_eq = list(aquarium.equipment.filter(status="needs_service"))
    hospital_lv = aquarium.livestock.filter(quarantine_status="hospital").count()
    equipment_score = 15
    if needs_service_eq:
        pen = min(10, len(needs_service_eq) * 5)
        equipment_score = max(5, equipment_score - pen)
        deductions.append({"category": "Equipment Service Due", "points": pen, "reason": f"{needs_service_eq[0].name} needs servicing.", "source": "equipment_registry"})
    if hospital_lv:
        equipment_score = max(0, equipment_score - 3)
        deductions.append({"category": "Hospitalized Livestock", "points": 3, "reason": f"{hospital_lv} livestock group in hospital status.", "source": "recorded_test"})

    overall = max(0, min(100, round(chemistry_score + stability_score + maintenance_score + equipment_score)))
    grade = "Optimal" if overall >= 88 else "Stable" if overall >= 75 else "Watch" if overall >= 58 else "Action Needed"
    confidence = "high" if len(tests) >= 4 and completeness >= 80 else "moderate" if len(tests) >= 2 and completeness >= 60 else "low"

    active_eq = aquarium.equipment.filter(status="active").count()
    total_tasks = aquarium.maintenance_tasks.count()

    return {
        "overallScore": overall,
        "grade": grade,
        "dataCompletenessPct": completeness,
        "confidence": confidence,
        "hasRecordedTests": True,
        "factors": [
            {"key": "chemistry", "label": "Water Chemistry", "score": chemistry_score, "maxScore": 45, "status": "optimal" if out_of_range == 0 else "watch" if chemistry_score >= 30 else "alert", "detail": f"{recorded_count}/{len(primary_keys)} primary parameters logged · {out_of_range} alert(s)."},
            {"key": "stability", "label": "Historical Stability", "score": stability_score, "maxScore": 20, "status": stability_status, "detail": stability_detail},
            {"key": "maintenance", "label": "Maintenance Discipline", "score": maintenance_score, "maxScore": 20, "status": "optimal" if not overdue_tasks else "watch" if len(overdue_tasks) == 1 else "alert", "detail": f"{total_tasks} scheduled task(s) · {len(overdue_tasks)} overdue."},
            {"key": "equipment", "label": "Equipment Readiness", "score": equipment_score, "maxScore": 15, "status": "optimal" if not needs_service_eq else "watch", "detail": f"{active_eq} active unit(s) · {len(needs_service_eq)} needing service."},
        ],
        "deductions": deductions,
        "summary": (
            f"All recorded {aquarium.category} parameters, maintenance schedules, and hardware units are optimal."
            if not deductions
            else f"{grade} ({overall}/100): {len(deductions)} factor(s) lowered the score, led by {deductions[0]['reason']}"
        ),
    }
