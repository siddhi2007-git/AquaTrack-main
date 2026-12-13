from typing import Any, Dict, List, Optional
from aquariums.services import (
    CATEGORY_TARGETS,
    evaluate_status,
    normalize_salinity_sg,
    normalize_temp_c,
    to_float,
)


def _linear_slope_per_week(points: List[Dict[str, float]]) -> Optional[float]:
    if len(points) < 3:
        return None
    n = len(points)
    sum_x = sum(p["t"] for p in points)
    sum_y = sum(p["v"] for p in points)
    sum_xy = sum(p["t"] * p["v"] for p in points)
    sum_xx = sum(p["t"] * p["t"] for p in points)
    denom = n * sum_xx - sum_x * sum_x
    if abs(denom) < 1e-9:
        return 0.0
    slope_per_day = (n * sum_xy - sum_x * sum_y) / denom
    return round(slope_per_day * 7.0, 3)


def analyze_early_warnings(aquarium) -> Dict[str, Any]:
    tests = list(aquarium.water_tests.order_by("tested_at"))
    data_count = len(tests)
    span_days = 0
    if data_count >= 2:
        delta = tests[-1].tested_at - tests[0].tested_at
        span_days = max(1, round(delta.total_seconds() / 86400.0))

    sufficient_trends = data_count >= 3
    focus_keys = (
        ["ph", "ammonia", "nitrite", "nitrate", "temperature", "alkalinity", "phosphate"]
        if aquarium.category == "freshwater"
        else ["ph", "ammonia", "nitrite", "nitrate", "temperature", "alkalinity", "salinity", "phosphate"]
    )
    targets = CATEGORY_TARGETS.get(aquarium.category, CATEGORY_TARGETS["reef"])
    latest = tests[-1] if tests else None
    has_corals = aquarium.livestock.filter(livestock_type="coral").exists()
    first_dt = tests[0].tested_at if tests else None

    alerts: List[Dict[str, Any]] = []
    parameter_trends: List[Dict[str, Any]] = []

    for key in focus_keys:
        spec = targets[key]
        points: List[Dict[str, float]] = []
        for rec in tests:
            raw = to_float(getattr(rec, key, None))
            if raw is None:
                continue
            if key == "temperature":
                val = normalize_temp_c(raw, rec.temperature_unit)
            elif key == "salinity":
                val = normalize_salinity_sg(raw, rec.salinity_unit)
            else:
                val = raw
            if val is None or first_dt is None:
                continue
            t_days = (rec.tested_at - first_dt).total_seconds() / 86400.0
            points.append({"t": t_days, "v": val})

        latest_val = points[-1]["v"] if points else None
        prev_val = points[-2]["v"] if len(points) >= 2 else None
        delta_prev = round(latest_val - prev_val, 3) if latest_val is not None and prev_val is not None else None
        weekly_slope = _linear_slope_per_week(points) if len(points) >= 3 and span_days >= 3 else None

        if len(points) < 3 or weekly_slope is None:
            direction = "insufficient_data"
        elif abs(weekly_slope) < (0.0002 if key == "salinity" else 0.01 if key == "phosphate" else 0.08):
            direction = "stable"
        else:
            direction = "rising" if weekly_slope > 0 else "falling"

        p_conf = "high" if len(points) >= 5 else "moderate" if len(points) >= 3 else "low" if points else "insufficient"

        parameter_trends.append(
            {
                "key": key,
                "label": spec["label"],
                "unit": spec["unit"],
                "sampleCount": len(points),
                "latestValue": latest_val,
                "previousValue": prev_val,
                "deltaFromPrevious": delta_prev,
                "weeklySlope": weekly_slope,
                "direction": direction,
                "confidence": p_conf,
            }
        )

        if latest is None:
            continue

        raw_latest = to_float(getattr(latest, key, None))
        if raw_latest is None:
            alerts.append(
                {
                    "id": f"ew-missing-{key}",
                    "parameterKey": key,
                    "parameterLabel": spec["label"],
                    "severity": "info",
                    "kind": "missing_data",
                    "confidence": "low",
                    "title": f"Missing {spec['label']} Reading",
                    "explanation": f"{spec['label']} was not recorded in the most recent test ({latest.tested_at:%Y-%m-%d}).",
                    "trendSummary": f"{len(points)} historical reading(s) logged overall.",
                    "recommendedActions": [
                        f"Log a fresh {spec['label']} test using a calibrated kit or photometer.",
                    ],
                    "latestValue": None,
                    "unit": spec["unit"],
                    "targetRange": f"{spec['min']}–{spec['max']} {spec['unit']}",
                }
            )
            continue

        norm_latest = (
            normalize_temp_c(raw_latest, latest.temperature_unit)
            if key == "temperature"
            else normalize_salinity_sg(raw_latest, latest.salinity_unit)
            if key == "salinity"
            else raw_latest
        )
        if norm_latest is None:
            continue

        status = evaluate_status(aquarium.category, key, norm_latest)
        if status in ("critical", "warning"):
            actions = [f"Re-test {spec['label']} to confirm reading before taking corrective action."]
            if key in ("ammonia", "nitrite"):
                actions.append("Perform a temperature- and salinity-matched 25–30% water change and inspect biological filtration.")
            elif key in ("nitrate", "phosphate"):
                actions.append("Schedule a 15–20% water change with 0 ppm TDS/nitrate water and clean mechanical media.")
            elif key == "alkalinity":
                actions.append(
                    "Verify dosing calibration and raise dKH gradually (<= 0.5 dKH/day)."
                    if has_corals
                    else "Check source water carbonate hardness before buffering."
                )
            elif key == "ph":
                actions.append("Increase surface gas exchange and verify pH calibration alongside KH.")
            elif key == "temperature":
                actions.append("Check heater thermostat against a reference thermometer; adjust <= 1 °C per 12 hours.")
            elif key == "salinity":
                actions.append("Calibrate refractometer with 35 ppt reference fluid and check ATO top-off.")

            alerts.append(
                {
                    "id": f"ew-breach-{key}",
                    "parameterKey": key,
                    "parameterLabel": spec["label"],
                    "severity": status,
                    "kind": "threshold_breach",
                    "confidence": "high" if len(points) >= 3 else "moderate",
                    "title": f"{spec['label']} {'Critical Breach' if status == 'critical' else 'Outside Target'} ({norm_latest} {spec['unit']})",
                    "explanation": f"Latest recorded {spec['label']} ({norm_latest} {spec['unit']}) is outside {aquarium.category} target ({spec['min']}–{spec['max']} {spec['unit']}).",
                    "trendSummary": (
                        f"Historical slope: {'+' if weekly_slope > 0 else ''}{weekly_slope} {spec['unit']}/week across {len(points)} tests."
                        if weekly_slope is not None
                        else "Insufficient multi-test history (< 3 readings) to quantify weekly velocity."
                    ),
                    "recommendedActions": actions,
                    "latestValue": norm_latest,
                    "unit": spec["unit"],
                    "targetRange": f"{spec['min']}–{spec['max']} {spec['unit']}",
                }
            )

        if len(points) >= 3 and weekly_slope is not None:
            nitrate_up = key == "nitrate" and weekly_slope >= 1.2 and norm_latest >= spec["max"] * 0.65
            alk_down = key == "alkalinity" and weekly_slope <= -0.18 and aquarium.category == "reef"
            ph_down = key == "ph" and weekly_slope <= -0.04
            if nitrate_up or alk_down or ph_down:
                alerts.append(
                    {
                        "id": f"ew-drift-{key}",
                        "parameterKey": key,
                        "parameterLabel": spec["label"],
                        "severity": "warning" if status == "optimal" else "info",
                        "kind": "rapid_drift",
                        "confidence": "high" if len(points) >= 5 else "moderate",
                        "title": f"Early Drift Warning: {spec['label']} {'Trending Up' if weekly_slope > 0 else 'Declining'}",
                        "explanation": f"Across {len(points)} tests ({span_days} days), {spec['label']} moved from {points[0]['v']} to {norm_latest} {spec['unit']} ({'+' if weekly_slope > 0 else ''}{weekly_slope} {spec['unit']}/week).",
                        "trendSummary": f"Linear regression slope across {len(points)} verified tests.",
                        "recommendedActions": [
                            "Inspect feeding/dosing rates and schedule a corrective water change if drift continues."
                        ],
                        "latestValue": norm_latest,
                        "unit": spec["unit"],
                        "targetRange": f"{spec['min']}–{spec['max']} {spec['unit']}",
                    }
                )

    overall_conf = "high" if data_count >= 5 else "moderate" if data_count >= 3 else "low" if data_count >= 1 else "insufficient"
    note = (
        "No water tests recorded yet. Predictive trend analysis is disabled until historical readings are logged."
        if data_count == 0
        else f"Only {data_count} test(s) recorded. Threshold checks are active, but trend-velocity predictions require at least 3 historical tests."
        if not sufficient_trends
        else f"{data_count} historical tests spanning {span_days} day(s) analyzed for threshold breaches and drift velocity."
    )

    rank = {"critical": 0, "warning": 1, "info": 2}
    alerts.sort(key=lambda a: rank.get(a["severity"], 9))

    return {
        "aquariumId": str(aquarium.id),
        "aquariumName": aquarium.name,
        "dataPointsCount": data_count,
        "spanDays": span_days,
        "overallConfidence": overall_conf,
        "sufficientHistoryForTrends": sufficient_trends,
        "alerts": alerts,
        "parameterTrends": parameter_trends,
        "dataAvailabilityNote": note,
    }
