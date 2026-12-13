from django.urls import path
from .views import AnalyticsSummaryView, ExportWaterTestsCSVView

urlpatterns = [
    path("summary/", AnalyticsSummaryView.as_view(), name="analytics-summary"),
    path("export/csv/", ExportWaterTestsCSVView.as_view(), name="analytics-export-csv"),
]
