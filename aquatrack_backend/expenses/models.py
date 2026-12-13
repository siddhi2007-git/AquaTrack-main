from django.core.validators import MinValueValidator
from django.db import models
from aquariums.models import Aquarium


class Expense(models.Model):
    CATEGORY_CHOICES = [
        ("livestock", "Fish & Coral"),
        ("equipment", "Equipment"),
        ("food", "Food"),
        ("maintenance", "Maintenance"),
        ("electricity", "Electricity"),
        ("consumables", "Consumables"),
    ]

    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="expenses")
    title = models.CharField(max_length=160)
    category = models.CharField(max_length=24, choices=CATEGORY_CHOICES, db_index=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0.01)])
    currency = models.CharField(max_length=6, default="USD")
    expense_date = models.DateField(db_index=True)
    vendor = models.CharField(max_length=120, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-expense_date", "-created_at"]
        indexes = [models.Index(fields=["aquarium", "expense_date"])]

    def __str__(self):
        return f"{self.title} ({self.amount} {self.currency})"
