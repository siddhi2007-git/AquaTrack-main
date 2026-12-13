import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("aquariums", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="MaintenanceTask",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=160)),
                (
                    "category",
                    models.CharField(
                        choices=[
                            ("water_change", "Water Change"),
                            ("filter_cleaning", "Filter Cleaning"),
                            ("equipment_service", "Equipment Maintenance"),
                            ("glass_cleaning", "Glass Cleaning"),
                            ("substrate_cleaning", "Substrate Cleaning"),
                            ("dosing_check", "Dosing Check"),
                            ("custom", "Custom"),
                        ],
                        default="water_change",
                        max_length=24,
                    ),
                ),
                (
                    "recurrence",
                    models.CharField(
                        choices=[
                            ("once", "Once"),
                            ("daily", "Daily"),
                            ("weekly", "Weekly"),
                            ("biweekly", "Biweekly"),
                            ("monthly", "Monthly"),
                        ],
                        default="weekly",
                        max_length=16,
                    ),
                ),
                ("due_date", models.DateField(db_index=True)),
                (
                    "status",
                    models.CharField(
                        choices=[("pending", "Pending"), ("completed", "Completed"), ("overdue", "Overdue")],
                        db_index=True,
                        default="pending",
                        max_length=16,
                    ),
                ),
                ("notes", models.TextField(blank=True)),
                ("last_completed_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="maintenance_tasks",
                        to="aquariums.aquarium",
                    ),
                ),
            ],
            options={
                "ordering": ["due_date"],
                "indexes": [models.Index(fields=["aquarium", "status", "due_date"], name="maintenance_aquariu_6a54bd_idx")],
            },
        ),
        migrations.CreateModel(
            name="MaintenanceHistory",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("task_title", models.CharField(max_length=160)),
                ("category", models.CharField(max_length=24)),
                ("completed_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("notes", models.TextField(blank=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="maintenance_history",
                        to="aquariums.aquarium",
                    ),
                ),
                (
                    "task",
                    models.ForeignKey(
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="history_logs",
                        to="maintenance.maintenancetask",
                    ),
                ),
            ],
            options={
                "verbose_name_plural": "Maintenance History",
                "ordering": ["-completed_at"],
            },
        ),
    ]
