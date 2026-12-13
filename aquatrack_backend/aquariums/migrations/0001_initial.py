import aquariums.models
import django.core.validators
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Aquarium",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=140)),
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
                (
                    "length_cm",
                    models.DecimalField(
                        decimal_places=2,
                        max_digits=7,
                        validators=[django.core.validators.MinValueValidator(1)],
                    ),
                ),
                (
                    "width_cm",
                    models.DecimalField(
                        decimal_places=2,
                        max_digits=7,
                        validators=[django.core.validators.MinValueValidator(1)],
                    ),
                ),
                (
                    "height_cm",
                    models.DecimalField(
                        decimal_places=2,
                        max_digits=7,
                        validators=[django.core.validators.MinValueValidator(1)],
                    ),
                ),
                (
                    "volume_liters",
                    models.DecimalField(
                        decimal_places=2,
                        max_digits=8,
                        validators=[django.core.validators.MinValueValidator(1)],
                    ),
                ),
                ("setup_date", models.DateField()),
                ("location", models.CharField(blank=True, max_length=120)),
                ("description", models.TextField(blank=True)),
                (
                    "passport_token",
                    models.SlugField(
                        db_index=True,
                        default=aquariums.models.generate_passport_token,
                        max_length=64,
                        unique=True,
                    ),
                ),
                ("is_public_passport", models.BooleanField(db_index=True, default=True)),
                ("passport_privacy", models.JSONField(default=aquariums.models.default_passport_privacy)),
                ("is_demo", models.BooleanField(db_index=True, default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "owner",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="aquariums",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ["-updated_at"],
                "indexes": [models.Index(fields=["owner", "category"], name="aquariums_a_owner_i_1d80aa_idx")],
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(("volume_liters__gt", 0)),
                        name="aquarium_positive_volume",
                    )
                ],
            },
        ),
        migrations.CreateModel(
            name="AquariumImage",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("image", models.ImageField(upload_to="aquariums/%Y/%m/")),
                ("caption", models.CharField(blank=True, max_length=200)),
                ("is_primary", models.BooleanField(default=False)),
                ("uploaded_at", models.DateTimeField(auto_now_add=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="images",
                        to="aquariums.aquarium",
                    ),
                ),
            ],
            options={
                "ordering": ["-is_primary", "-uploaded_at"],
            },
        ),
    ]
