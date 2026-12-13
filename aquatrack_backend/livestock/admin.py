from django.contrib import admin
from .models import Livestock


@admin.register(Livestock)
class LivestockAdmin(admin.ModelAdmin):
    list_display = ("common_name", "livestock_type", "quantity", "aquarium", "quarantine_status")
    list_filter = ("livestock_type", "quarantine_status", "care_level")
    search_fields = ("common_name", "scientific_name")
