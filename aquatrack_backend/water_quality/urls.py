from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    EarlyWarningAnalysisView,
    WaterParameterConfigViewSet,
    WaterTestRecordViewSet,
)

router = DefaultRouter()
router.register("configs", WaterParameterConfigViewSet, basename="water-param-config")
router.register("tests", WaterTestRecordViewSet, basename="water-test")

urlpatterns = [
    path("early-warnings/", EarlyWarningAnalysisView.as_view(), name="water-early-warnings"),
    path("", include(router.urls)),
]
