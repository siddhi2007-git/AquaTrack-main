from rest_framework import serializers
from aquariums.models import Aquarium
from .models import WaterParameterConfig, WaterTestRecord


class WaterParameterConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterParameterConfig
        fields = "__all__"


class WaterTestRecordSerializer(serializers.ModelSerializer):
    aquarium_id = serializers.PrimaryKeyRelatedField(
        source="aquarium", queryset=Aquarium.objects.all()
    )
    alerts = serializers.SerializerMethodField()

    class Meta:
        model = WaterTestRecord
        fields = [
            "id",
            "aquarium_id",
            "tested_at",
            "ph",
            "temperature",
            "temperature_unit",
            "ammonia",
            "nitrite",
            "nitrate",
            "salinity",
            "salinity_unit",
            "alkalinity",
            "calcium",
            "magnesium",
            "phosphate",
            "notes",
            "alerts",
            "created_at",
        ]
        read_only_fields = ["id", "alerts", "created_at"]

    def validate_aquarium_id(self, aquarium):
        request = self.context.get("request")
        if request and aquarium.owner != request.user:
            raise serializers.ValidationError("You can only record water tests for your own aquariums.")
        return aquarium

    def get_alerts(self, obj):
        configs = WaterParameterConfig.objects.filter(category=obj.aquarium.category)
        alerts = []
        for cfg in configs:
            val = getattr(obj, cfg.parameter_key, None)
            if val is None:
                continue
            if (cfg.critical_min is not None and val < cfg.critical_min) or (
                cfg.critical_max is not None and val > cfg.critical_max
            ):
                alerts.append({"parameter": cfg.parameter_key, "severity": "critical", "value": float(val)})
            elif val < cfg.min_value or val > cfg.max_value:
                alerts.append({"parameter": cfg.parameter_key, "severity": "warning", "value": float(val)})
        return alerts
