from rest_framework import permissions, serializers, viewsets
from aquariums.models import Aquarium
from aquatrack_backend.permissions import IsOwner
from .models import JournalEntry


class JournalEntrySerializer(serializers.ModelSerializer):
    aquarium_id = serializers.PrimaryKeyRelatedField(source="aquarium", queryset=Aquarium.objects.all())

    class Meta:
        model = JournalEntry
        fields = [
            "id",
            "aquarium_id",
            "title",
            "entry_date",
            "observation_type",
            "content",
            "coral_or_plant_notes",
            "photo",
            "before_photo",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_aquarium_id(self, aquarium):
        request = self.context.get("request")
        if request and aquarium.owner != request.user:
            raise serializers.ValidationError("You can only create journal entries for your own aquariums.")
        return aquarium


class JournalEntryViewSet(viewsets.ModelViewSet):
    serializer_class = JournalEntrySerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]
    filterset_fields = ["aquarium", "observation_type"]

    def get_queryset(self):
        return JournalEntry.objects.filter(aquarium__owner=self.request.user).select_related("aquarium")
