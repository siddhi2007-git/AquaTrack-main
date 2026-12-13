from django.db import models
from aquariums.models import Aquarium


class WaterParameterConfig(models.Model):
    """Aquarium-category-specific water parameter reference ranges (never universal)."""

    category = models.CharField(max_length=16, choices=Aquarium.CATEGORY_CHOICES, db_index=True)
    parameter_key = models.CharField(max_length=32)
    label = models.CharField(max_length=64)
    unit = models.CharField(max_length=16)
    min_value = models.DecimalField(max_digits=8, decimal_places=4)
    max_value = models.DecimalField(max_digits=8, decimal_places=4)
    critical_min = models.DecimalField(max_digits=8, decimal_places=4, null=True, blank=True)
    critical_max = models.DecimalField(max_digits=8, decimal_places=4, null=True, blank=True)

    class Meta:
        unique_together = ("category", "parameter_key")
        ordering = ["category", "parameter_key"]

    def __str__(self):
        return f"{self.category} · {self.label} ({self.min_value}-{self.max_value} {self.unit})"


class WaterTestRecord(models.Model):
    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="water_tests")
    tested_at = models.DateTimeField(db_index=True)
    ph = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    temperature = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    temperature_unit = models.CharField(max_length=1, choices=[("C", "C"), ("F", "F")], default="C")
    ammonia = models.DecimalField(max_digits=6, decimal_places=3, null=True, blank=True)
    nitrite = models.DecimalField(max_digits=6, decimal_places=3, null=True, blank=True)
    nitrate = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    salinity = models.DecimalField(max_digits=7, decimal_places=4, null=True, blank=True)
    salinity_unit = models.CharField(max_length=4, choices=[("SG", "SG"), ("ppt", "ppt")], default="SG")
    alkalinity = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    calcium = models.DecimalField(max_digits=6, decimal_places=1, null=True, blank=True)
    magnesium = models.DecimalField(max_digits=6, decimal_places=1, null=True, blank=True)
    phosphate = models.DecimalField(max_digits=6, decimal_places=3, null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-tested_at"]
        indexes = [models.Index(fields=["aquarium", "-tested_at"])]

    def __str__(self):
        return f"{self.aquarium.name} test @ {self.tested_at:%Y-%m-%d}"
