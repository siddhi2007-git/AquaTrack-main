import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("aquariums", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="Equipment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=140)),
                ("brand", models.CharField(max_length=100)),
                ("model_number", models.CharField(blank=True, max_length=100)),
                (
                    "category",
                    models.CharField(
                        choices=[
                            ("filter", "Filter"),
                            ("heater", "Heater"),
                            ("lighting", "Lighting"),
                            ("pump", "Pump / Wave Maker"),
                            ("protein_skimmer", "Protein Skimmer"),
                            ("dosing_pump", "Dosing Pump"),
                            ("test_kit", "Test Kit"),
                            ("other", "Other"),
                        ],
                        db_index=True,
                        max_length=24,
                    ),
                ),
                ("wattage", models.PositiveIntegerField(blank=True, null=True)),
                ("purchase_date", models.DateField()),
                ("warranty_expiry", models.DateField(blank=True, null=True)),
                ("maintenance_interval_days", models.PositiveIntegerField(default=30)),
                ("last_serviced_date", models.DateField(blank=True, null=True)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("active", "Active"),
                            ("needs_service", "Needs Service"),
                            ("backup", "Backup"),
                            ("retired", "Retired"),
                        ],
                        default="active",
                        max_length=20,
                    ),
                ),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="equipment",
                        to="aquariums.aquarium",
                    ),
                ),
            ],
            options={
                "verbose_name_plural": "Equipment",
                "ordering": ["category", "name"],
            },
        ),
        migrations.CreateModel(
            name="EquipmentMaintenance",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("serviced_at", models.DateField()),
                ("action_taken", models.CharField(max_length=200)),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "equipment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="service_logs",
                        to="equipment.equipment",
                    ),
                ),
            ],
            options={
                "ordering": ["-serviced_at"],
            },
        ),
    ]
