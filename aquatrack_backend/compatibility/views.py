from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Species
from .serializers import CompatibilityRequestSerializer, SpeciesSerializer


class SpeciesViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Species.objects.all()
    serializer_class = SpeciesSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["water_type", "livestock_type", "temperament"]
    search_fields = ["common_name", "scientific_name"]


class CompatibilityCheckView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CompatibilityRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sp_a = Species.objects.filter(pk=serializer.validated_data["species_a"]).first()
        sp_b = Species.objects.filter(pk=serializer.validated_data["species_b"]).first()

        if not sp_a or not sp_b:
            return Response(
                {
                    "verdict": "insufficient_info",
                    "reasons": [
                        {
                            "factor": "Reference Data",
                            "status": "unknown",
                            "detail": "One or both species are missing from the verified reference table.",
                        }
                    ],
                    "sources": [],
                },
                status=status.HTTP_200_OK,
            )

        reasons = []
        conflict = False

        a_marine = sp_a.water_type in ("saltwater", "reef")
        b_marine = sp_b.water_type in ("saltwater", "reef")
        if a_marine != b_marine:
            conflict = True
            reasons.append(
                {
                    "factor": "Water Environment",
                    "status": "conflict",
                    "detail": f"{sp_a.common_name} ({sp_a.water_type}) cannot share water with {sp_b.common_name} ({sp_b.water_type}).",
                }
            )
        else:
            reasons.append({"factor": "Water Environment", "status": "pass", "detail": "Matching aquatic environment."})

        temp_min = max(sp_a.temp_min_c, sp_b.temp_min_c)
        temp_max = min(sp_a.temp_max_c, sp_b.temp_max_c)
        if temp_min > temp_max:
            conflict = True
            reasons.append({"factor": "Temperature", "status": "conflict", "detail": "Temperature ranges do not overlap."})
        else:
            reasons.append(
                {"factor": "Temperature", "status": "pass", "detail": f"Overlap: {temp_min}-{temp_max} C."}
            )

        ph_min = max(sp_a.ph_min, sp_b.ph_min)
        ph_max = min(sp_a.ph_max, sp_b.ph_max)
        if ph_min > ph_max:
            conflict = True
            reasons.append({"factor": "pH Range", "status": "conflict", "detail": "pH windows do not overlap."})
        else:
            reasons.append({"factor": "pH Range", "status": "pass", "detail": f"Overlap: pH {ph_min}-{ph_max}."})

        if (sp_a.livestock_type == "coral" and sp_b.reef_safe in ("no", "caution")) or (
            sp_b.livestock_type == "coral" and sp_a.reef_safe in ("no", "caution")
        ):
            conflict = True
            reasons.append(
                {"factor": "Reef Safety", "status": "warning", "detail": "Potential coral-nipping risk detected."}
            )

        conflicts_a = [c.strip().lower() for c in sp_a.known_conflicts_csv.split(",") if c.strip()]
        conflicts_b = [c.strip().lower() for c in sp_b.known_conflicts_csv.split(",") if c.strip()]
        if any(c in sp_b.common_name.lower() for c in conflicts_a) or any(
            c in sp_a.common_name.lower() for c in conflicts_b
        ):
            conflict = True
            reasons.append(
                {"factor": "Documented Aggression", "status": "conflict", "detail": "Known conflict recorded between species."}
            )

        verdict = "potential_conflict" if conflict else "compatible"
        return Response(
            {
                "verdict": verdict,
                "species_a": SpeciesSerializer(sp_a).data,
                "species_b": SpeciesSerializer(sp_b).data,
                "reasons": reasons,
                "sources": list({sp_a.source_reference, sp_b.source_reference}),
            }
        )
