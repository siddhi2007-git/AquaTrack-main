from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import CompatibilityCheckView, SpeciesViewSet

router = DefaultRouter()
router.register("species", SpeciesViewSet, basename="species")

urlpatterns = [
    path("check/", CompatibilityCheckView.as_view(), name="compatibility-check"),
    path("", include(router.urls)),
]
