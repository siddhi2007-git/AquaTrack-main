from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Species",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("common_name", models.CharField(max_length=120, unique=True)),
                ("scientific_name", models.CharField(db_index=True, max_length=140)),
                ("livestock_type", models.CharField(default="fish", max_length=16)),
                (
                    "water_type",
                    models.CharField(
                        choices=[
                            ("freshwater", "Freshwater"),
                            ("saltwater", "Saltwater"),
                            ("reef", "Reef"),
                        ],
                        db_index=True,
                        max_length=16,
                    ),
                ),
                ("temp_min_c", models.DecimalField(decimal_places=1, max_digits=4)),
                ("temp_max_c", models.DecimalField(decimal_places=1, max_digits=4)),
                ("ph_min", models.DecimalField(decimal_places=1, max_digits=3)),
                ("ph_max", models.DecimalField(decimal_places=1, max_digits=3)),
                ("salinity_min_sg", models.DecimalField(blank=True, decimal_places=4, max_digits=6, null=True)),
                ("salinity_max_sg", models.DecimalField(blank=True, decimal_places=4, max_digits=6, null=True)),
                ("min_tank_liters", models.PositiveIntegerField(default=40)),
                (
                    "temperament",
                    models.CharField(
                        choices=[
                            ("peaceful", "Peaceful"),
                            ("semi-aggressive", "Semi-Aggressive"),
                            ("aggressive", "Aggressive"),
                            ("territorial", "Territorial"),
                        ],
                        default="peaceful",
                        max_length=24,
                    ),
                ),
                (
                    "reef_safe",
                    models.CharField(
                        choices=[("yes", "Yes"), ("caution", "With Caution"), ("no", "No"), ("n/a", "N/A")],
                        default="n/a",
                        max_length=12,
                    ),
                ),
                ("habitat_zone", models.CharField(default="mid", max_length=24)),
                ("known_conflicts_csv", models.TextField(blank=True, help_text="Comma-separated known conflict species")),
                ("source_reference", models.CharField(default="FishBase & Aquatic Husbandry Compendium", max_length=200)),
            ],
            options={
                "verbose_name_plural": "Species",
                "ordering": ["common_name"],
            },
        ),
    ]
