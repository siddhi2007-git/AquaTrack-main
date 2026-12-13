from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from aquatrack_backend.permissions import IsOwner
from equipment.serializers import EquipmentSerializer
from livestock.serializers import LivestockSerializer
from maintenance.serializers import MaintenanceHistorySerializer
from water_quality.serializers import WaterTestRecordSerializer
from .models import Aquarium, AquariumImage, default_passport_privacy, generate_passport_token
from .serializers import (
    AquariumImageSerializer,
    AquariumSerializer,
    PassportSettingsUpdateSerializer,
)
from .services import compute_aquarium_health_score


class AquariumViewSet(viewsets.ModelViewSet):
    serializer_class = AquariumSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]
    filterset_fields = ["category", "is_demo"]
    search_fields = ["name", "location", "description"]
    ordering_fields = ["name", "volume_liters", "setup_date", "updated_at"]

    def get_queryset(self):
        return Aquarium.objects.filter(owner=self.request.user).prefetch_related("images")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["get"], url_path="digital-twin")
    def digital_twin(self, request, pk=None):
        aquarium = self.get_object()
        latest_test = aquarium.water_tests.order_by("-tested_at").first()
        health = compute_aquarium_health_score(aquarium)
        return Response(
            {
                "aquarium_id": aquarium.id,
                "name": aquarium.name,
                "category": aquarium.category,
                "volume_liters": float(aquarium.volume_liters),
                "health_score": health["overallScore"],
                "health": health,
                "latest_tested_at": latest_test.tested_at if latest_test else None,
                "latest_test": WaterTestRecordSerializer(latest_test).data if latest_test else None,
                "livestock_count": aquarium.livestock.count(),
                "equipment_count": aquarium.equipment.count(),
                "data_provenance": "actual_database_records_only",
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["patch"], url_path="passport")
    def passport(self, request, pk=None):
        aquarium = self.get_object()
        serializer = PassportSettingsUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        current_privacy = default_passport_privacy()
        if isinstance(aquarium.passport_privacy, dict):
            current_privacy.update(aquarium.passport_privacy)

        if "passport_privacy" in validated:
            current_privacy.update(validated["passport_privacy"])
        if "is_public_passport" in validated:
            aquarium.is_public_passport = validated["is_public_passport"]
            current_privacy["is_public"] = validated["is_public_passport"]
        elif "passport_privacy" in validated and "is_public" in validated["passport_privacy"]:
            aquarium.is_public_passport = validated["passport_privacy"]["is_public"]

        aquarium.passport_privacy = current_privacy
        aquarium.save(update_fields=["is_public_passport", "passport_privacy", "updated_at"])
        return Response(AquariumSerializer(aquarium).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="passport/regenerate")
    def regenerate_passport(self, request, pk=None):
        aquarium = self.get_object()
        aquarium.passport_token = generate_passport_token()
        aquarium.save(update_fields=["passport_token", "updated_at"])
        return Response(
            {"passport_token": aquarium.passport_token},
            status=status.HTTP_200_OK,
        )


class AquariumImageViewSet(viewsets.ModelViewSet):
    serializer_class = AquariumImageSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]

    def get_queryset(self):
        return AquariumImage.objects.filter(aquarium__owner=self.request.user)


class PublicAquariumPassportView(APIView):
    """Strictly read-only public endpoint governed by owner privacy controls."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        aquarium = get_object_or_404(Aquarium.objects.select_related("owner"), passport_token=token)
        privacy = default_passport_privacy()
        if isinstance(aquarium.passport_privacy, dict):
            privacy.update(aquarium.passport_privacy)
        privacy["is_public"] = bool(aquarium.is_public_passport)

        if not aquarium.is_public_passport:
            return Response(
                {"detail": "This Aquarium Passport has been marked private by its owner."},
                status=status.HTTP_404_NOT_FOUND,
            )

        health = compute_aquarium_health_score(aquarium)
        primary_img = aquarium.images.first()
        photo_url = request.build_absolute_uri(primary_img.image.url) if primary_img else ""

        aquarium_payload = {
            "id": str(aquarium.id),
            "name": aquarium.name,
            "category": aquarium.category,
            "length_cm": float(aquarium.length_cm),
            "width_cm": float(aquarium.width_cm),
            "height_cm": float(aquarium.height_cm),
            "volume_liters": float(aquarium.volume_liters),
            "setup_date": aquarium.setup_date.isoformat(),
            "description": aquarium.description,
            "photo_url": photo_url,
            "is_demo": aquarium.is_demo,
        }
        if privacy.get("show_location"):
            aquarium_payload["location"] = aquarium.location
        if privacy.get("show_owner_name"):
            full_name = f"{aquarium.owner.first_name} {aquarium.owner.last_name}".strip()
            aquarium_payload["owner_display_name"] = full_name or aquarium.owner.username

        water_tests = (
            WaterTestRecordSerializer(aquarium.water_tests.order_by("tested_at"), many=True).data
            if privacy.get("show_water_history")
            else []
        )
        livestock = (
            LivestockSerializer(aquarium.livestock.all(), many=True).data
            if privacy.get("show_livestock")
            else []
        )
        maintenance_history = (
            MaintenanceHistorySerializer(aquarium.maintenance_history.order_by("-completed_at")[:25], many=True).data
            if privacy.get("show_maintenance")
            else []
        )
        equipment = (
            EquipmentSerializer(aquarium.equipment.all(), many=True).data
            if privacy.get("show_equipment")
            else []
        )

        return Response(
            {
                "passport_token": aquarium.passport_token,
                "aquarium": aquarium_payload,
                "privacy": privacy,
                "health": health,
                "water_tests": water_tests,
                "livestock": livestock,
                "maintenance_history": maintenance_history,
                "equipment": equipment,
                "generated_at": timezone.now().isoformat(),
            },
            status=status.HTTP_200_OK,
        )
