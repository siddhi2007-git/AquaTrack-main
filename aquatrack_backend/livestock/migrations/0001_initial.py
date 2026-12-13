import django.core.validators
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("aquariums", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="Livestock",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                (
                    "livestock_type",
                    models.CharField(
                        choices=[
                            ("fish", "Fish"),
                            ("coral", "Coral"),
                            ("plant", "Aquatic Plant"),
                            ("invertebrate", "Invertebrate"),
                        ],
                        db_index=True,
                        max_length=16,
                    ),
                ),
                ("common_name", models.CharField(max_length=120)),
                ("scientific_name", models.CharField(blank=True, max_length=140)),
                ("quantity", models.PositiveIntegerField(default=1, validators=[django.core.validators.MinValueValidator(1)])),
                ("date_introduced", models.DateField()),
                ("feeding_schedule", models.CharField(blank=True, max_length=200)),
                (
                    "care_level",
                    models.CharField(
                        choices=[("easy", "Easy"), ("moderate", "Moderate"), ("expert", "Expert")],
                        default="moderate",
                        max_length=16,
                    ),
                ),
                ("care_notes", models.TextField(blank=True)),
                (
                    "quarantine_status",
                    models.CharField(
                        choices=[
                            ("display", "Display"),
                            ("quarantine", "Quarantine"),
                            ("acclimating", "Acclimating"),
                            ("hospital", "Hospital"),
                        ],
                        default="display",
                        max_length=16,
                    ),
                ),
                ("health_observations", models.TextField(blank=True)),
                ("photo", models.ImageField(blank=True, null=True, upload_to="livestock/%Y/%m/")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="livestock",
                        to="aquariums.aquarium",
                    ),
                ),
            ],
            options={
                "ordering": ["-date_introduced", "common_name"],
                "indexes": [models.Index(fields=["aquarium", "livestock_type"], name="livestock_l_aquariu_8a8d7a_idx")],
            },
        ),
    ]
