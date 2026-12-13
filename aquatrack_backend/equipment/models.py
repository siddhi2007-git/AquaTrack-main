from django.db import models
from aquariums.models import Aquarium


class Equipment(models.Model):
    CATEGORY_CHOICES = [
        ("filter", "Filter"),
        ("heater", "Heater"),
        ("lighting", "Lighting"),
        ("pump", "Pump / Wave Maker"),
        ("protein_skimmer", "Protein Skimmer"),
        ("dosing_pump", "Dosing Pump"),
        ("test_kit", "Test Kit"),
        ("other", "Other"),
    ]
    STATUS_CHOICES = [
        ("active", "Active"),
        ("needs_service", "Needs Service"),
        ("backup", "Backup"),
        ("retired", "Retired"),
    ]

    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="equipment")
    name = models.CharField(max_length=140)
    brand = models.CharField(max_length=100)
    model_number = models.CharField(max_length=100, blank=True)
    category = models.CharField(max_length=24, choices=CATEGORY_CHOICES, db_index=True)
    wattage = models.PositiveIntegerField(null=True, blank=True)
    purchase_date = models.DateField()
    warranty_expiry = models.DateField(null=True, blank=True)
    maintenance_interval_days = models.PositiveIntegerField(default=30)
    last_serviced_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active")
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["category", "name"]
        verbose_name_plural = "Equipment"

    def __str__(self):
        return f"{self.name} ({self.aquarium.name})"


class EquipmentMaintenance(models.Model):
    equipment = models.ForeignKey(Equipment, on_delete=models.CASCADE, related_name="service_logs")
    serviced_at = models.DateField()
    action_taken = models.CharField(max_length=200)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-serviced_at"]
