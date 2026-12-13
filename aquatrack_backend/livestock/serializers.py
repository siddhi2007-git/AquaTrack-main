from rest_framework import serializers
from aquariums.models import Aquarium
from .models import Livestock


class LivestockSerializer(serializers.ModelSerializer):
    aquarium_id = serializers.PrimaryKeyRelatedField(
        source="aquarium", queryset=Aquarium.objects.all()
    )

    class Meta:
        model = Livestock
        fields = [
            "id",
            "aquarium_id",
            "livestock_type",
            "common_name",
            "scientific_name",
            "quantity",
            "date_introduced",
            "feeding_schedule",
            "care_level",
            "care_notes",
            "quarantine_status",
            "health_observations",
            "photo",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_aquarium_id(self, aquarium):
        request = self.context.get("request")
        if request and aquarium.owner != request.user:
            raise serializers.ValidationError("You can only add livestock to your own aquariums.")
        return aquarium
