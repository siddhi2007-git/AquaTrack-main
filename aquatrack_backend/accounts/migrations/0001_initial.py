from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="UserProfile",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                (
                    "experience_level",
                    models.CharField(
                        choices=[
                            ("beginner", "Beginner"),
                            ("intermediate", "Intermediate"),
                            ("advanced", "Advanced"),
                            ("reef_specialist", "Reef Specialist"),
                        ],
                        default="intermediate",
                        max_length=32,
                    ),
                ),
                (
                    "preferred_temp_unit",
                    models.CharField(
                        choices=[("C", "Celsius"), ("F", "Fahrenheit")],
                        default="C",
                        max_length=1,
                    ),
                ),
                (
                    "preferred_volume_unit",
                    models.CharField(
                        choices=[("L", "Liters"), ("gal", "Gallons")],
                        default="L",
                        max_length=4,
                    ),
                ),
                ("monthly_budget", models.DecimalField(decimal_places=2, default=250.0, max_digits=10)),
                ("bio", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="profile",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
        ),
        migrations.CreateModel(
            name="Notification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("aquarium_id", models.PositiveIntegerField(blank=True, db_index=True, null=True)),
                (
                    "severity",
                    models.CharField(
                        choices=[("info", "Info"), ("warning", "Warning"), ("alert", "Alert")],
                        default="info",
                        max_length=16,
                    ),
                ),
                ("title", models.CharField(max_length=180)),
                ("message", models.TextField()),
                ("read", models.BooleanField(db_index=True, default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="notifications",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ["-created_at"],
                "indexes": [models.Index(fields=["user", "read", "-created_at"], name="accounts_no_user_id_8f8f5e_idx")],
            },
        ),
    ]
