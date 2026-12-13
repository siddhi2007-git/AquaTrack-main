from rest_framework import permissions, serializers, viewsets
from aquariums.models import Aquarium
from aquatrack_backend.permissions import IsOwner
from .models import Equipment, EquipmentMaintenance


class EquipmentMaintenanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = EquipmentMaintenance
        fields = "__all__"


class EquipmentSerializer(serializers.ModelSerializer):
    aquarium_id = serializers.PrimaryKeyRelatedField(source="aquarium", queryset=Aquarium.objects.all())
    service_logs = EquipmentMaintenanceSerializer(many=True, read_only=True)

    class Meta:
        model = Equipment
        fields = [
            "id",
            "aquarium_id",
            "name",
            "brand",
            "model_number",
            "category",
            "wattage",
            "purchase_date",
            "warranty_expiry",
            "maintenance_interval_days",
            "last_serviced_date",
            "status",
            "notes",
            "service_logs",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_aquarium_id(self, aquarium):
        request = self.context.get("request")
        if request and aquarium.owner != request.user:
            raise serializers.ValidationError("You can only register equipment on your own aquariums.")
        return aquarium


class EquipmentViewSet(viewsets.ModelViewSet):
    serializer_class = EquipmentSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]
    filterset_fields = ["aquarium", "category", "status"]

    def get_queryset(self):
        return Equipment.objects.filter(aquarium__owner=self.request.user).prefetch_related("service_logs")
