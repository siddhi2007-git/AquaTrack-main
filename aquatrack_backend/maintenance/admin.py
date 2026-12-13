from django.contrib import admin
from .models import MaintenanceHistory, MaintenanceTask


@admin.register(MaintenanceTask)
class MaintenanceTaskAdmin(admin.ModelAdmin):
    list_display = ("title", "aquarium", "category", "recurrence", "due_date", "status")
    list_filter = ("status", "category", "recurrence")


@admin.register(MaintenanceHistory)
class MaintenanceHistoryAdmin(admin.ModelAdmin):
    list_display = ("task_title", "aquarium", "category", "completed_at")
