from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import LivestockViewSet

router = DefaultRouter()
router.register("", LivestockViewSet, basename="livestock")

urlpatterns = [path("", include(router.urls))]
