from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import MaintenanceHistoryViewSet, MaintenanceTaskViewSet

router = DefaultRouter()
router.register("tasks", MaintenanceTaskViewSet, basename="maintenance-task")
router.register("history", MaintenanceHistoryViewSet, basename="maintenance-history")

urlpatterns = [path("", include(router.urls))]
