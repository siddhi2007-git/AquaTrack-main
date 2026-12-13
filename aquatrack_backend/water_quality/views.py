from django.shortcuts import get_object_or_404
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from aquariums.models import Aquarium
from aquatrack_backend.permissions import IsOwner
from .models import WaterParameterConfig, WaterTestRecord
from .serializers import WaterParameterConfigSerializer, WaterTestRecordSerializer
from .services import analyze_early_warnings


class WaterParameterConfigViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = WaterParameterConfig.objects.all()
    serializer_class = WaterParameterConfigSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["category"]


class WaterTestRecordViewSet(viewsets.ModelViewSet):
    serializer_class = WaterTestRecordSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]
    filterset_fields = ["aquarium"]
    ordering_fields = ["tested_at", "ph", "nitrate", "alkalinity"]

    def get_queryset(self):
        return WaterTestRecord.objects.filter(aquarium__owner=self.request.user).select_related("aquarium")


class EarlyWarningAnalysisView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        aquarium_id = request.query_params.get("aquarium")
        if not aquarium_id:
            return Response(
                {"detail": "Query parameter 'aquarium' is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        aquarium = get_object_or_404(Aquarium, id=aquarium_id, owner=request.user)
        report = analyze_early_warnings(aquarium)
        return Response(report, status=status.HTTP_200_OK)
