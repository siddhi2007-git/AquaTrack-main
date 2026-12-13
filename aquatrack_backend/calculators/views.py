from django.shortcuts import get_object_or_404
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from aquariums.models import Aquarium
from aquariums.services import (
    compute_aquarium_health_score,
    normalize_salinity_sg,
    normalize_temp_c,
    to_float,
)


class VolumeCalcSerializer(serializers.Serializer):
    length_cm = serializers.FloatField(min_value=1)
    width_cm = serializers.FloatField(min_value=1)
    height_cm = serializers.FloatField(min_value=1)
    displacement_pct = serializers.FloatField(min_value=0, max_value=50, default=12)


class WaterChangeCalcSerializer(serializers.Serializer):
    volume_liters = serializers.FloatField(min_value=1)
    change_percent = serializers.FloatField(min_value=1, max_value=90)
    current_nitrate_ppm = serializers.FloatField(min_value=0, default=0)


class SalinityCalcSerializer(serializers.Serializer):
    specific_gravity = serializers.FloatField(min_value=1.0, max_value=1.035)


class WhatIfSimulationSerializer(serializers.Serializer):
    aquarium_id = serializers.IntegerField(min_value=1)
    waterChangePct = serializers.FloatField(min_value=0, max_value=80, default=20)
    displacementPct = serializers.FloatField(min_value=0, max_value=50, default=15)
    sourceNitratePpm = serializers.FloatField(min_value=0, max_value=100, default=0)
    sourcePhosphatePpm = serializers.FloatField(min_value=0, max_value=10, default=0)
    sourceTempC = serializers.FloatField(min_value=10, max_value=36, default=25.0)
    sourceAlkalinityDkh = serializers.FloatField(min_value=0, max_value=16, default=8.5)
    sourceSalinitySg = serializers.FloatField(min_value=1.0, max_value=1.035, default=1.0255)
    targetPhOverride = serializers.FloatField(required=False, allow_null=True, min_value=4.5, max_value=9.5)
    targetTempOverride = serializers.FloatField(required=False, allow_null=True, min_value=10, max_value=36)
    targetNitrateOverride = serializers.FloatField(required=False, allow_null=True, min_value=0, max_value=200)
    targetAlkalinityOverride = serializers.FloatField(required=False, allow_null=True, min_value=0, max_value=18)
    targetSalinityOverride = serializers.FloatField(required=False, allow_null=True, min_value=1.0, max_value=1.035)
    targetPhosphateOverride = serializers.FloatField(required=False, allow_null=True, min_value=0, max_value=10)


class VolumeCalculatorView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        s = VolumeCalcSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        gross_l = (d["length_cm"] * d["width_cm"] * d["height_cm"]) / 1000.0
        net_l = gross_l * (1.0 - d["displacement_pct"] / 100.0)
        return Response(
            {
                "gross_liters": round(gross_l, 2),
                "net_liters": round(net_l, 2),
                "net_us_gallons": round(net_l * 0.264172, 2),
                "explanation": "Gross = (L*W*H)/1000; Net subtracts hardscape/substrate displacement.",
            },
            status=status.HTTP_200_OK,
        )


class WaterChangeCalculatorView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        s = WaterChangeCalcSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        liters = d["volume_liters"] * (d["change_percent"] / 100.0)
        projected_no3 = d["current_nitrate_ppm"] * (1.0 - d["change_percent"] / 100.0)
        return Response(
            {
                "replace_liters": round(liters, 2),
                "replace_us_gallons": round(liters * 0.264172, 2),
                "marine_salt_grams_35ppt": round(liters * 38.2, 1),
                "projected_nitrate_ppm": round(projected_no3, 2),
                "explanation": "Assumes 0 ppm nitrate RODI replacement water and ~38.2 g/L marine salt mix for 35 ppt.",
            }
        )


class SalinityConverterView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        s = SalinityCalcSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        sg = s.validated_data["specific_gravity"]
        ppt = (sg - 1.0) / 0.000754
        return Response(
            {
                "specific_gravity": sg,
                "ppt": round(ppt, 2),
                "conductivity_ms_cm": round(ppt * 1.514, 2),
                "explanation": "Calculated at 25 C reference temperature.",
            }
        )


class WhatIfSimulationView(APIView):
    """Isolated What-If mass-balance simulator; never mutates actual aquarium records."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        s = WhatIfSimulationSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        aquarium = get_object_or_404(Aquarium, id=d["aquarium_id"], owner=request.user)
        latest = aquarium.water_tests.order_by("-tested_at").first()

        defaults = (
            {"ph": 7.0, "temperature": 24.5, "ammonia": 0.0, "nitrite": 0.0, "nitrate": 15.0, "salinity": None, "alkalinity": 4.0, "calcium": None, "magnesium": None, "phosphate": 0.5}
            if aquarium.category == "freshwater"
            else {"ph": 8.2, "temperature": 25.0, "ammonia": 0.0, "nitrite": 0.0, "nitrate": 12.0, "salinity": 1.0235, "alkalinity": 8.8, "calcium": 400.0, "magnesium": 1290.0, "phosphate": 0.1}
            if aquarium.category == "saltwater"
            else {"ph": 8.2, "temperature": 25.4, "ammonia": 0.0, "nitrite": 0.0, "nitrate": 8.0, "salinity": 1.0258, "alkalinity": 8.5, "calcium": 425.0, "magnesium": 1340.0, "phosphate": 0.05}
        )

        before = {
            "ph": to_float(latest.ph) if latest and latest.ph is not None else defaults["ph"],
            "temperature": normalize_temp_c(to_float(latest.temperature), latest.temperature_unit) if latest and latest.temperature is not None else defaults["temperature"],
            "ammonia": to_float(latest.ammonia) if latest and latest.ammonia is not None else defaults["ammonia"],
            "nitrite": to_float(latest.nitrite) if latest and latest.nitrite is not None else defaults["nitrite"],
            "nitrate": to_float(latest.nitrate) if latest and latest.nitrate is not None else defaults["nitrate"],
            "salinity": None if aquarium.category == "freshwater" else (normalize_salinity_sg(to_float(latest.salinity), latest.salinity_unit) if latest and latest.salinity is not None else defaults["salinity"]),
            "alkalinity": to_float(latest.alkalinity) if latest and latest.alkalinity is not None else defaults["alkalinity"],
            "calcium": to_float(latest.calcium) if latest and latest.calcium is not None else defaults["calcium"],
            "magnesium": to_float(latest.magnesium) if latest and latest.magnesium is not None else defaults["magnesium"],
            "phosphate": to_float(latest.phosphate) if latest and latest.phosphate is not None else defaults["phosphate"],
        }
        is_estimated = {k: (latest is None or getattr(latest, k, None) is None) for k in defaults}

        disp = d["displacementPct"]
        wc = d["waterChangePct"]
        f = wc / 100.0
        gross_l = round((float(aquarium.length_cm) * float(aquarium.width_cm) * float(aquarium.height_cm)) / 1000.0, 1)
        net_l = round(gross_l * (1.0 - disp / 100.0), 1)
        replace_l = round(net_l * f, 1)

        target_ppt = 0.0 if aquarium.category == "freshwater" else (d["sourceSalinitySg"] - 1.0) / 0.000754
        salt_g = 0 if aquarium.category == "freshwater" else round(replace_l * 38.2 * (target_ppt / 35.0))

        def mix(cur, src):
            return None if cur is None else cur * (1.0 - f) + src * f

        neutral_ph = 7.0 if aquarium.category == "freshwater" else 8.2
        sim_ph = round(before["ph"] + (neutral_ph - before["ph"]) * f * 0.65, 2) if before["ph"] is not None else None

        after = {
            "ph": d["targetPhOverride"] if d.get("targetPhOverride") is not None else sim_ph,
            "temperature": d["targetTempOverride"] if d.get("targetTempOverride") is not None else (round(mix(before["temperature"], d["sourceTempC"]), 1) if before["temperature"] is not None else None),
            "ammonia": round(before["ammonia"] * (1.0 - f), 3) if before["ammonia"] is not None else None,
            "nitrite": round(before["nitrite"] * (1.0 - f), 3) if before["nitrite"] is not None else None,
            "nitrate": d["targetNitrateOverride"] if d.get("targetNitrateOverride") is not None else (round(mix(before["nitrate"], d["sourceNitratePpm"]), 1) if before["nitrate"] is not None else None),
            "salinity": None if aquarium.category == "freshwater" else (d["targetSalinityOverride"] if d.get("targetSalinityOverride") is not None else (round(mix(before["salinity"], d["sourceSalinitySg"]), 4) if before["salinity"] is not None else None)),
            "alkalinity": d["targetAlkalinityOverride"] if d.get("targetAlkalinityOverride") is not None else (round(mix(before["alkalinity"], d["sourceAlkalinityDkh"]), 2) if before["alkalinity"] is not None else None),
            "calcium": round(before["calcium"] * (1.0 - f) + 425.0 * f) if before["calcium"] is not None else None,
            "magnesium": round(before["magnesium"] * (1.0 - f) + 1340.0 * f) if before["magnesium"] is not None else None,
            "phosphate": d["targetPhosphateOverride"] if d.get("targetPhosphateOverride") is not None else (round(mix(before["phosphate"], d["sourcePhosphatePpm"]), 3) if before["phosphate"] is not None else None),
        }

        health_before = compute_aquarium_health_score(aquarium)
        health_after = compute_aquarium_health_score(aquarium, override_values=after)

        formulas = [
            {
                "name": "Net Water Volume (with Hardscape Displacement)",
                "equation": "V_net = ((L × W × H) / 1000) × (1 - d / 100)",
                "substituted": f"(({aquarium.length_cm} × {aquarium.width_cm} × {aquarium.height_cm}) / 1000) × (1 - {disp}/100)",
                "result": f"{net_l} L (Gross {gross_l} L)",
                "assumption": f"Assumes {disp}% internal displacement by rock and substrate.",
            },
            {
                "name": "Replacement Water Volume",
                "equation": "V_replace = V_net × (WC% / 100)",
                "substituted": f"{net_l} L × ({wc}% / 100)",
                "result": f"{replace_l} L ({round(replace_l * 0.264172, 1)} US gal)",
                "assumption": "Assumes complete homogeneous mixing after water replacement.",
            },
            {
                "name": "Mass-Balance Nitrate Dilution",
                "equation": "NO3_after = NO3_before × (1 - f) + NO3_source × f",
                "substituted": f"{before['nitrate']} × (1 - {f:.2f}) + {d['sourceNitratePpm']} × {f:.2f}",
                "result": f"{after['nitrate']} ppm",
                "assumption": "Ignores concurrent biological nitrification during replacement.",
            },
            {
                "name": "Alkalinity Buffer Mixing",
                "equation": "KH_after = KH_before × (1 - f) + KH_source × f",
                "substituted": f"{before['alkalinity']} × (1 - {f:.2f}) + {d['sourceAlkalinityDkh']} × {f:.2f}",
                "result": f"{after['alkalinity']} dKH",
                "assumption": "Assumes no abiotic precipitation during water mixing.",
            },
            {
                "name": "Thermal Equilibrium Mixing",
                "equation": "T_after = T_tank × (1 - f) + T_new × f",
                "substituted": f"{before['temperature']} × (1 - {f:.2f}) + {d['sourceTempC']} × {f:.2f}",
                "result": f"{after['temperature']} °C",
                "assumption": "Neglects ambient room heat loss during pump transfer.",
            },
        ]

        if aquarium.category != "freshwater":
            formulas.append(
                {
                    "name": "Marine Salt Mix Requirement",
                    "equation": "m_salt = V_replace × 38.2 g/L × (S_ppt / 35)",
                    "substituted": f"{replace_l} L × 38.2 × ({target_ppt:.1f} / 35)",
                    "result": f"{salt_g / 1000:.2f} kg ({salt_g} g)",
                    "assumption": "Based on ~38.2 g/L hydrated synthetic reef salt yield at 25 °C.",
                }
            )

        return Response(
            {
                "grossVolumeLiters": gross_l,
                "netVolumeLiters": net_l,
                "replaceVolumeLiters": replace_l,
                "saltGrams35Ppt": salt_g,
                "before": before,
                "after": after,
                "isBaselineEstimated": is_estimated,
                "healthBefore": health_before,
                "healthAfter": health_after,
                "formulas": formulas,
                "assumptions": [
                    "All simulations run in an isolated sandbox and never overwrite actual recorded water tests.",
                    "Mass-balance dilution assumes complete mixing and zero biological uptake during replacement.",
                    "pH estimation reflects partial carbonate equilibration; dissolved CO2 shifts pH independently.",
                ],
            },
            status=status.HTTP_200_OK,
        )
