from django.db import models
from aquariums.models import Aquarium


class MaintenanceTask(models.Model):
    CATEGORY_CHOICES = [
        ("water_change", "Water Change"),
        ("filter_cleaning", "Filter Cleaning"),
        ("equipment_service", "Equipment Maintenance"),
        ("glass_cleaning", "Glass Cleaning"),
        ("substrate_cleaning", "Substrate Cleaning"),
        ("dosing_check", "Dosing Check"),
        ("custom", "Custom"),
    ]
    RECURRENCE_CHOICES = [
        ("once", "Once"),
        ("daily", "Daily"),
        ("weekly", "Weekly"),
        ("biweekly", "Biweekly"),
        ("monthly", "Monthly"),
    ]
    STATUS_CHOICES = [("pending", "Pending"), ("completed", "Completed"), ("overdue", "Overdue")]

    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="maintenance_tasks")
    title = models.CharField(max_length=160)
    category = models.CharField(max_length=24, choices=CATEGORY_CHOICES, default="water_change")
    recurrence = models.CharField(max_length=16, choices=RECURRENCE_CHOICES, default="weekly")
    due_date = models.DateField(db_index=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="pending", db_index=True)
    notes = models.TextField(blank=True)
    last_completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["due_date"]
        indexes = [models.Index(fields=["aquarium", "status", "due_date"])]

    def __str__(self):
        return f"{self.title} ({self.aquarium.name})"


class MaintenanceHistory(models.Model):
    task = models.ForeignKey(MaintenanceTask, on_delete=models.SET_NULL, null=True, related_name="history_logs")
    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="maintenance_history")
    task_title = models.CharField(max_length=160)
    category = models.CharField(max_length=24)
    completed_at = models.DateTimeField(auto_now_add=True, db_index=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-completed_at"]
        verbose_name_plural = "Maintenance History"
