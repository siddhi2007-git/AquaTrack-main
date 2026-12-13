from django.db import models
from aquariums.models import Aquarium


class JournalEntry(models.Model):
    OBSERVATION_CHOICES = [
        ("growth", "Coral / Plant Growth"),
        ("milestone", "Milestone"),
        ("health", "Health"),
        ("aquascape", "Aquascape"),
        ("water_clarity", "Water Clarity"),
    ]

    aquarium = models.ForeignKey(Aquarium, on_delete=models.CASCADE, related_name="journal_entries")
    title = models.CharField(max_length=160)
    entry_date = models.DateField(db_index=True)
    observation_type = models.CharField(max_length=24, choices=OBSERVATION_CHOICES, default="growth")
    content = models.TextField()
    coral_or_plant_notes = models.TextField(blank=True)
    photo = models.ImageField(upload_to="journal/%Y/%m/", null=True, blank=True)
    before_photo = models.ImageField(upload_to="journal/before/%Y/%m/", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-entry_date", "-created_at"]
        verbose_name_plural = "Journal Entries"

    def __str__(self):
        return f"{self.title} ({self.entry_date})"
