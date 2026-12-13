from django.contrib import admin
from .models import Species


@admin.register(Species)
class SpeciesAdmin(admin.ModelAdmin):
    list_display = ("common_name", "scientific_name", "water_type", "temperament", "reef_safe")
    list_filter = ("water_type", "temperament", "reef_safe")
    search_fields = ("common_name", "scientific_name")
