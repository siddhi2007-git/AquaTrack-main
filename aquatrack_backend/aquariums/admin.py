from django.contrib import admin
from .models import Aquarium, AquariumImage


@admin.register(Aquarium)
class AquariumAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "category", "volume_liters", "setup_date", "is_demo")
    list_filter = ("category", "is_demo")
    search_fields = ("name", "owner__username", "location")


@admin.register(AquariumImage)
class AquariumImageAdmin(admin.ModelAdmin):
    list_display = ("aquarium", "caption", "is_primary", "uploaded_at")
