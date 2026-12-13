import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("aquariums", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="WaterParameterConfig",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                (
                    "category",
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
                ("parameter_key", models.CharField(max_length=32)),
                ("label", models.CharField(max_length=64)),
                ("unit", models.CharField(max_length=16)),
                ("min_value", models.DecimalField(decimal_places=4, max_digits=8)),
                ("max_value", models.DecimalField(decimal_places=4, max_digits=8)),
                ("critical_min", models.DecimalField(blank=True, decimal_places=4, max_digits=8, null=True)),
                ("critical_max", models.DecimalField(blank=True, decimal_places=4, max_digits=8, null=True)),
            ],
            options={
                "ordering": ["category", "parameter_key"],
                "unique_together": {("category", "parameter_key")},
            },
        ),
        migrations.CreateModel(
            name="WaterTestRecord",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("tested_at", models.DateTimeField(db_index=True)),
                ("ph", models.DecimalField(blank=True, decimal_places=2, max_digits=4, null=True)),
                ("temperature", models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
                ("temperature_unit", models.CharField(choices=[("C", "C"), ("F", "F")], default="C", max_length=1)),
                ("ammonia", models.DecimalField(blank=True, decimal_places=3, max_digits=6, null=True)),
                ("nitrite", models.DecimalField(blank=True, decimal_places=3, max_digits=6, null=True)),
                ("nitrate", models.DecimalField(blank=True, decimal_places=2, max_digits=6, null=True)),
                ("salinity", models.DecimalField(blank=True, decimal_places=4, max_digits=7, null=True)),
                ("salinity_unit", models.CharField(choices=[("SG", "SG"), ("ppt", "ppt")], default="SG", max_length=4)),
                ("alkalinity", models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
                ("calcium", models.DecimalField(blank=True, decimal_places=1, max_digits=6, null=True)),
                ("magnesium", models.DecimalField(blank=True, decimal_places=1, max_digits=6, null=True)),
                ("phosphate", models.DecimalField(blank=True, decimal_places=3, max_digits=6, null=True)),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="water_tests",
                        to="aquariums.aquarium",
                    ),
                ),
            ],
            options={
                "ordering": ["-tested_at"],
                "indexes": [models.Index(fields=["aquarium", "-tested_at"], name="water_quali_aquariu_314d54_idx")],
            },
        ),
    ]
