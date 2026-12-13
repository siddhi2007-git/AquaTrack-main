from django.contrib import admin
from .models import WaterParameterConfig, WaterTestRecord


@admin.register(WaterParameterConfig)
class WaterParameterConfigAdmin(admin.ModelAdmin):
    list_display = ("category", "parameter_key", "min_value", "max_value", "unit")
    list_filter = ("category",)


@admin.register(WaterTestRecord)
class WaterTestRecordAdmin(admin.ModelAdmin):
    list_display = ("aquarium", "tested_at", "ph", "temperature", "nitrate", "alkalinity", "salinity")
    list_filter = ("aquarium__category",)
