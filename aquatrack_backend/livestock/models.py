from django.core.validators import MinValueValidator
from django.db import models
from aquariums.models import Aquarium


class Livestock(models.Model):
    TYPE_CHOICES = [
        ("fish", "Fish"),
        ("coral", "Coral"),
        ("plant", "Aquatic Plant"),
        ("invertebrate", "Invertebrate"),
    ]
    QUARANTINE_CHOICES = [
        ("display", "Display"),
        ("quarantine", "Quarantine"),
        ("acclimating", "Acclimating"),
        ("hospital", "Hospital"),
    ]
    CARE_CHOICES = [("easy", "Easy"), ("moderate", "Moderate"), ("expert", "Expert")]

    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="livestock")
    livestock_type = models.CharField(max_length=16, choices=TYPE_CHOICES, db_index=True)
    common_name = models.CharField(max_length=120)
    scientific_name = models.CharField(max_length=140, blank=True)
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    date_introduced = models.DateField()
    feeding_schedule = models.CharField(max_length=200, blank=True)
    care_level = models.CharField(max_length=16, choices=CARE_CHOICES, default="moderate")
    care_notes = models.TextField(blank=True)
    quarantine_status = models.CharField(max_length=16, choices=QUARANTINE_CHOICES, default="display")
    health_observations = models.TextField(blank=True)
    photo = models.ImageField(upload_to="livestock/%Y/%m/", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date_introduced", "common_name"]
        indexes = [models.Index(fields=["aquarium", "livestock_type"])]

    def __str__(self):
        return f"{self.common_name} x{self.quantity} ({self.aquarium.name})"
