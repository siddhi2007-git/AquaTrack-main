from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from aquatrack_backend.permissions import IsOwner
from .models import MaintenanceHistory, MaintenanceTask
from .serializers import MaintenanceHistorySerializer, MaintenanceTaskSerializer


class MaintenanceTaskViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceTaskSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]
    filterset_fields = ["aquarium", "status", "category"]

    def get_queryset(self):
        return MaintenanceTask.objects.filter(aquarium__owner=self.request.user).select_related("aquarium")

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        task = self.get_object()
        notes = (request.data.get("notes") or "").strip()
        now = timezone.now()
        task.status = "completed"
        task.last_completed_at = now
        task.save(update_fields=["status", "last_completed_at"])

        log = MaintenanceHistory.objects.create(
            task=task,
            aquarium=task.aquarium,
            task_title=task.title,
            category=task.category,
            notes=notes or "Marked completed.",
        )
        return Response(
            {
                "task": MaintenanceTaskSerializer(task).data,
                "history_log": MaintenanceHistorySerializer(log).data,
            },
            status=status.HTTP_200_OK,
        )


class MaintenanceHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = MaintenanceHistorySerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["aquarium"]

    def get_queryset(self):
        return MaintenanceHistory.objects.filter(aquarium__owner=self.request.user)
