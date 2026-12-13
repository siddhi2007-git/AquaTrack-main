from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AquariumImageViewSet, AquariumViewSet, PublicAquariumPassportView

router = DefaultRouter()
router.register("images", AquariumImageViewSet, basename="aquarium-image")
router.register("", AquariumViewSet, basename="aquarium")

urlpatterns = [
    path("passport/<str:token>/", PublicAquariumPassportView.as_view(), name="aquarium-public-passport"),
    path("", include(router.urls)),
]
