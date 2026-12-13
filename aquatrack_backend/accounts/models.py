from django.contrib.auth.models import User
from django.db import models


class UserProfile(models.Model):
    EXPERIENCE_CHOICES = [
        ("beginner", "Beginner"),
        ("intermediate", "Intermediate"),
        ("advanced", "Advanced"),
        ("reef_specialist", "Reef Specialist"),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    experience_level = models.CharField(max_length=32, choices=EXPERIENCE_CHOICES, default="intermediate")
    preferred_temp_unit = models.CharField(max_length=1, choices=[("C", "Celsius"), ("F", "Fahrenheit")], default="C")
    preferred_volume_unit = models.CharField(max_length=4, choices=[("L", "Liters"), ("gal", "Gallons")], default="L")
    monthly_budget = models.DecimalField(max_digits=10, decimal_places=2, default=250.00)
    bio = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} ({self.experience_level})"


class Notification(models.Model):
    SEVERITY_CHOICES = [("info", "Info"), ("warning", "Warning"), ("alert", "Alert")]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    aquarium_id = models.PositiveIntegerField(null=True, blank=True, db_index=True)
    severity = models.CharField(max_length=16, choices=SEVERITY_CHOICES, default="info")
    title = models.CharField(max_length=180)
    message = models.TextField()
    read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "read", "-created_at"])]

    def __str__(self):
        return f"[{self.severity}] {self.title}"
