import csv
from django.db.models import Avg, Count, Sum
from django.http import HttpResponse
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from aquariums.models import Aquarium
from expenses.models import Expense
from journal.models import JournalEntry
from maintenance.models import MaintenanceHistory, MaintenanceTask
from water_quality.models import WaterTestRecord


class AnalyticsSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        aquarium_id = request.query_params.get("aquarium")
        aquariums = Aquarium.objects.filter(owner=request.user)
        if aquarium_id:
            aquariums = aquariums.filter(pk=aquarium_id)

        tests = WaterTestRecord.objects.filter(aquarium__in=aquariums)
        tasks = MaintenanceTask.objects.filter(aquarium__in=aquariums)
        history = MaintenanceHistory.objects.filter(aquarium__in=aquariums)
        expenses = Expense.objects.filter(aquarium__in=aquariums)
        journals = JournalEntry.objects.filter(aquarium__in=aquariums)

        return Response(
            {
                "aquarium_count": aquariums.count(),
                "water_test_count": tests.count(),
                "water_averages": tests.aggregate(
                    avg_ph=Avg("ph"),
                    avg_nitrate=Avg("nitrate"),
                    avg_alkalinity=Avg("alkalinity"),
                    avg_phosphate=Avg("phosphate"),
                ),
                "maintenance": {
                    "pending": tasks.filter(status="pending").count(),
                    "overdue": tasks.filter(status="overdue").count(),
                    "completed_logs": history.count(),
                },
                "expenses": {
                    "total_spend": expenses.aggregate(total=Sum("amount"))["total"] or 0,
                    "by_category": list(
                        expenses.values("category").annotate(total=Sum("amount"), count=Count("id"))
                    ),
                },
                "journal_count": journals.count(),
            }
        )


class ExportWaterTestsCSVView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        aquarium_id = request.query_params.get("aquarium")
        qs = WaterTestRecord.objects.filter(aquarium__owner=request.user).select_related("aquarium")
        if aquarium_id:
            qs = qs.filter(aquarium_id=aquarium_id)

        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="aquatrack_water_tests.csv"'
        writer = csv.writer(response)
        writer.writerow(
            [
                "Tested At",
                "Aquarium",
                "Category",
                "pH",
                "Temperature",
                "Unit",
                "Ammonia",
                "Nitrite",
                "Nitrate",
                "Salinity",
                "Alkalinity",
                "Calcium",
                "Magnesium",
                "Phosphate",
                "Notes",
            ]
        )
        for rec in qs.order_by("tested_at"):
            writer.writerow(
                [
                    rec.tested_at.isoformat(),
                    rec.aquarium.name,
                    rec.aquarium.category,
                    rec.ph,
                    rec.temperature,
                    rec.temperature_unit,
                    rec.ammonia,
                    rec.nitrite,
                    rec.nitrate,
                    rec.salinity,
                    rec.alkalinity,
                    rec.calcium,
                    rec.magnesium,
                    rec.phosphate,
                    rec.notes,
                ]
            )
        return response
