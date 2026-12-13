import secrets
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from django.db import models


def generate_passport_token():
    return f"aqp-{secrets.token_urlsafe(9).lower()}"


def default_passport_privacy():
    return {
        "is_public": True,
        "show_water_history": True,
        "show_livestock": True,
        "show_maintenance": True,
        "show_equipment": True,
        "show_owner_name": False,
        "show_location": False,
    }


class Aquarium(models.Model):
    CATEGORY_CHOICES = [
        ("freshwater", "Freshwater"),
        ("saltwater", "Saltwater"),
        ("reef", "Reef"),
    ]

    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="aquariums")
    name = models.CharField(max_length=140)
    category = models.CharField(max_length=16, choices=CATEGORY_CHOICES, db_index=True)
    length_cm = models.DecimalField(max_digits=7, decimal_places=2, validators=[MinValueValidator(1)])
    width_cm = models.DecimalField(max_digits=7, decimal_places=2, validators=[MinValueValidator(1)])
    height_cm = models.DecimalField(max_digits=7, decimal_places=2, validators=[MinValueValidator(1)])
    volume_liters = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(1)])
    setup_date = models.DateField()
    location = models.CharField(max_length=120, blank=True)
    description = models.TextField(blank=True)
    passport_token = models.SlugField(
        max_length=64,
        unique=True,
        default=generate_passport_token,
        db_index=True,
    )
    is_public_passport = models.BooleanField(default=True, db_index=True)
    passport_privacy = models.JSONField(default=default_passport_privacy)
    is_demo = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        indexes = [models.Index(fields=["owner", "category"])]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(volume_liters__gt=0),
                name="aquarium_positive_volume",
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.category}, {self.volume_liters}L)"


class AquariumImage(models.Model):
    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="aquariums/%Y/%m/")
    caption = models.CharField(max_length=200, blank=True)
    is_primary = models.BooleanField(default=False)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_primary", "-uploaded_at"]
