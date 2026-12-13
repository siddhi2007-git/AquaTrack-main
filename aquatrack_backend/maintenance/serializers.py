from rest_framework import serializers
from aquariums.models import Aquarium
from .models import MaintenanceHistory, MaintenanceTask


class MaintenanceTaskSerializer(serializers.ModelSerializer):
    aquarium_id = serializers.PrimaryKeyRelatedField(
        source="aquarium", queryset=Aquarium.objects.all()
    )

    class Meta:
        model = MaintenanceTask
        fields = [
            "id",
            "aquarium_id",
            "title",
            "category",
            "recurrence",
            "due_date",
            "status",
            "notes",
            "last_completed_at",
            "created_at",
        ]
        read_only_fields = ["id", "last_completed_at", "created_at"]

    def validate_aquarium_id(self, aquarium):
        request = self.context.get("request")
        if request and aquarium.owner != request.user:
            raise serializers.ValidationError("You can only schedule maintenance for your own aquariums.")
        return aquarium


class MaintenanceHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = MaintenanceHistory
        fields = "__all__"
