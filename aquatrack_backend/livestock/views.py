from rest_framework import permissions, viewsets
from aquatrack_backend.permissions import IsOwner
from .models import Livestock
from .serializers import LivestockSerializer


class LivestockViewSet(viewsets.ModelViewSet):
    serializer_class = LivestockSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]
    filterset_fields = ["aquarium", "livestock_type", "quarantine_status"]
    search_fields = ["common_name", "scientific_name"]

    def get_queryset(self):
        return Livestock.objects.filter(aquarium__owner=self.request.user).select_related("aquarium")
