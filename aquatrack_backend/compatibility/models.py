from django.db import models
from aquariums.models import Aquarium


class Species(models.Model):
    TEMPERAMENT_CHOICES = [
        ("peaceful", "Peaceful"),
        ("semi-aggressive", "Semi-Aggressive"),
        ("aggressive", "Aggressive"),
        ("territorial", "Territorial"),
    ]
    REEF_SAFE_CHOICES = [("yes", "Yes"), ("caution", "With Caution"), ("no", "No"), ("n/a", "N/A")]

    common_name = models.CharField(max_length=120, unique=True)
    scientific_name = models.CharField(max_length=140, db_index=True)
    livestock_type = models.CharField(max_length=16, default="fish")
    water_type = models.CharField(max_length=16, choices=Aquarium.CATEGORY_CHOICES, db_index=True)
    temp_min_c = models.DecimalField(max_digits=4, decimal_places=1)
    temp_max_c = models.DecimalField(max_digits=4, decimal_places=1)
    ph_min = models.DecimalField(max_digits=3, decimal_places=1)
    ph_max = models.DecimalField(max_digits=3, decimal_places=1)
    salinity_min_sg = models.DecimalField(max_digits=6, decimal_places=4, null=True, blank=True)
    salinity_max_sg = models.DecimalField(max_digits=6, decimal_places=4, null=True, blank=True)
    min_tank_liters = models.PositiveIntegerField(default=40)
    temperament = models.CharField(max_length=24, choices=TEMPERAMENT_CHOICES, default="peaceful")
    reef_safe = models.CharField(max_length=12, choices=REEF_SAFE_CHOICES, default="n/a")
    habitat_zone = models.CharField(max_length=24, default="mid")
    known_conflicts_csv = models.TextField(blank=True, help_text="Comma-separated known conflict species")
    source_reference = models.CharField(max_length=200, default="FishBase & Aquatic Husbandry Compendium")

    class Meta:
        ordering = ["common_name"]
        verbose_name_plural = "Species"

    def __str__(self):
        return f"{self.common_name} ({self.scientific_name})"
