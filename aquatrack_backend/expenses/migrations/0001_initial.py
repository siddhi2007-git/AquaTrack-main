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
            name="Expense",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=160)),
                (
                    "category",
                    models.CharField(
                        choices=[
                            ("livestock", "Fish & Coral"),
                            ("equipment", "Equipment"),
                            ("food", "Food"),
                            ("maintenance", "Maintenance"),
                            ("electricity", "Electricity"),
                            ("consumables", "Consumables"),
                        ],
                        db_index=True,
                        max_length=24,
                    ),
                ),
                ("amount", models.DecimalField(decimal_places=2, max_digits=10, validators=[django.core.validators.MinValueValidator(0.01)])),
                ("currency", models.CharField(default="USD", max_length=6)),
                ("expense_date", models.DateField(db_index=True)),
                ("vendor", models.CharField(blank=True, max_length=120)),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "aquarium",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="expenses",
                        to="aquariums.aquarium",
                    ),
                ),
            ],
            options={
                "ordering": ["-expense_date", "-created_at"],
                "indexes": [models.Index(fields=["aquarium", "expense_date"], name="expenses_ex_aquariu_316187_idx")],
            },
        ),
    ]
