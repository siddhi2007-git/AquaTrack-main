import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("aquariums", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="JournalEntry",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=160)),
                ("entry_date", models.DateField(db_index=True)),
                (
                    "observation_type",
                    models.CharField(
                        choices=[
                            ("growth", "Coral / Plant Growth"),
                            ("milestone", "Milestone"),
                            ("health", "Health"),
                            ("aquascape", "Aquascape"),
                            ("water_clarity", "Water Clarity"),
                        ],
                        default="growth",
                        max_length=24,
                    ),
                ),
                ("content", models.TextField()),
                ("coral_or_plant_notes", models.TextField(blank=True)),
                ("photo", models.ImageField(blank=True, null=True, upload_to="journal/%Y/%m/")),
                ("before_photo", models.ImageField(blank=True, null=True, upload_to="journal/before/%Y/%m/")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="journal_entries",
                        to="aquariums.aquarium",
                    ),
                ),
            ],
            options={
                "verbose_name_plural": "Journal Entries",
                "ordering": ["-entry_date", "-created_at"],
            },
        ),
    ]
