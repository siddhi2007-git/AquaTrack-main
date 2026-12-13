import datetime
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone
from accounts.models import UserProfile
from aquariums.models import Aquarium
from compatibility.models import Species
from equipment.models import Equipment
from expenses.models import Expense
from journal.models import JournalEntry
from livestock.models import Livestock
from maintenance.models import MaintenanceTask
from water_quality.models import WaterParameterConfig, WaterTestRecord


class Command(BaseCommand):
    help = "Seeds isolated Hackathon Demo account, 3 sample aquariums, category water configs, species, and history."

    def add_arguments(self, parser):
        parser.add_argument(
            "--demo-password",
            type=str,
            default="AquaTrackDemo2026!",
            help="Password for the isolated demo user account (demo_aquarist).",
        )

    def handle(self, *args, **options):
        # 1. Seed category-specific reference parameter configurations
        configs = [
            ("freshwater", "ph", "pH", "pH", 6.5, 7.6, 6.0, 8.2),
            ("freshwater", "temperature", "Temperature", "C", 22.0, 27.0, 19.0, 30.0),
            ("freshwater", "ammonia", "Ammonia", "ppm", 0, 0.02, None, 0.25),
            ("freshwater", "nitrite", "Nitrite", "ppm", 0, 0.02, None, 0.25),
            ("freshwater", "nitrate", "Nitrate", "ppm", 5, 30, None, 50),
            ("saltwater", "ph", "pH", "pH", 8.0, 8.4, 7.7, 8.6),
            ("saltwater", "temperature", "Temperature", "C", 24.0, 26.5, 21.5, 28.5),
            ("saltwater", "salinity", "Salinity", "SG", 1.021, 1.025, 1.018, 1.028),
            ("saltwater", "nitrate", "Nitrate", "ppm", 0, 25, None, 45),
            ("reef", "ph", "pH", "pH", 8.1, 8.4, 7.8, 8.55),
            ("reef", "temperature", "Temperature", "C", 24.5, 26.2, 23.0, 27.5),
            ("reef", "salinity", "Salinity", "SG", 1.025, 1.026, 1.023, 1.028),
            ("reef", "alkalinity", "Alkalinity", "dKH", 8.0, 9.5, 7.0, 11.0),
            ("reef", "calcium", "Calcium", "ppm", 400, 450, 360, 500),
            ("reef", "magnesium", "Magnesium", "ppm", 1280, 1400, 1180, 1500),
            ("reef", "nitrate", "Nitrate", "ppm", 2, 15, None, 25),
            ("reef", "phosphate", "Phosphate", "ppm", 0.02, 0.1, None, 0.25),
        ]
        for cat, key, label, unit, mn, mx, cmin, cmax in configs:
            WaterParameterConfig.objects.update_or_create(
                category=cat,
                parameter_key=key,
                defaults={
                    "label": label,
                    "unit": unit,
                    "min_value": mn,
                    "max_value": mx,
                    "critical_min": cmin,
                    "critical_max": cmax,
                },
            )

        # 2. Seed reference species table
        species_rows = [
            ("Ocellaris Clownfish", "Amphiprion ocellaris", "fish", "reef", 24, 27, 8.0, 8.4, 1.023, 1.026, 75, "peaceful", "yes", "mid", "maroon clownfish,lionfish"),
            ("Blue Regal Tang", "Paracanthurus hepatus", "fish", "reef", 24, 26.5, 8.1, 8.4, 1.024, 1.026, 450, "semi-aggressive", "yes", "mid", "powder blue tang"),
            ("Flame Angelfish", "Centropyge loricula", "fish", "saltwater", 23.5, 26.5, 8.0, 8.4, 1.022, 1.026, 260, "semi-aggressive", "caution", "reef_rock", "lps corals,dwarf angelfish"),
            ("Hammer Coral", "Fimbriaphyllia ancora", "coral", "reef", 24.5, 26.0, 8.1, 8.4, 1.025, 1.026, 110, "territorial", "yes", "reef_rock", "flame angelfish,butterflyfish"),
            ("Cardinal Tetra", "Paracheirodon axelrodi", "fish", "freshwater", 23, 27, 5.8, 7.2, None, None, 75, "peaceful", "n/a", "mid", "oscar cichlid,angelfish"),
        ]
        for row in species_rows:
            Species.objects.update_or_create(
                common_name=row[0],
                defaults={
                    "scientific_name": row[1],
                    "livestock_type": row[2],
                    "water_type": row[3],
                    "temp_min_c": row[4],
                    "temp_max_c": row[5],
                    "ph_min": row[6],
                    "ph_max": row[7],
                    "salinity_min_sg": row[8],
                    "salinity_max_sg": row[9],
                    "min_tank_liters": row[10],
                    "temperament": row[11],
                    "reef_safe": row[12],
                    "habitat_zone": row[13],
                    "known_conflicts_csv": row[14],
                },
            )

        # 3. Create isolated demo user (separate from real user accounts)
        demo_user, created = User.objects.get_or_create(
            username="demo_aquarist",
            defaults={"email": "demo@aquatrack.app", "first_name": "Maya", "last_name": "Lin"},
        )
        if created:
            demo_user.set_password(options["demo_password"])
            demo_user.save()
        UserProfile.objects.get_or_create(
            user=demo_user,
            defaults={"experience_level": "reef_specialist", "monthly_budget": 280.00},
        )

        # 4. Create 3 clearly labeled sample aquariums (Reef, Freshwater, Saltwater)
        reef, _ = Aquarium.objects.get_or_create(
            owner=demo_user,
            name="Coral Spire 340L Reef",
            defaults={
                "category": "reef",
                "length_cm": 120,
                "width_cm": 55,
                "height_cm": 52,
                "volume_liters": 343,
                "setup_date": datetime.date(2025, 2, 14),
                "location": "Living Room Gallery Wall",
                "description": "Mixed SPS & LPS rimless reef tank with sump and automated dosing.",
                "passport_token": "aqp-coral-spire-340l",
                "is_public_passport": True,
                "is_demo": True,
            },
        )
        Aquarium.objects.get_or_create(
            owner=demo_user,
            name="Kyoto Nature 180L Planted",
            defaults={
                "category": "freshwater",
                "length_cm": 90,
                "width_cm": 45,
                "height_cm": 45,
                "volume_liters": 182,
                "setup_date": datetime.date(2025, 5, 3),
                "location": "Study Desk",
                "description": "CO2-injected Nature Aquarium with driftwood and Cardinal Tetras.",
                "passport_token": "aqp-kyoto-nature-180l",
                "is_public_passport": True,
                "is_demo": True,
            },
        )
        Aquarium.objects.get_or_create(
            owner=demo_user,
            name="Pelagic Arch 450L FOWLR",
            defaults={
                "category": "saltwater",
                "length_cm": 150,
                "width_cm": 55,
                "height_cm": 55,
                "volume_liters": 453,
                "setup_date": datetime.date(2024, 11, 20),
                "location": "Studio Lounge",
                "description": "Fish-only marine display with live rock arches and tangs.",
                "passport_token": "aqp-pelagic-arch-450l",
                "is_public_passport": True,
                "is_demo": True,
            },
        )

        # Seed sample water test, livestock, equipment, maintenance, expense, and journal on Reef tank
        if not reef.water_tests.exists():
            WaterTestRecord.objects.create(
                aquarium=reef,
                tested_at=timezone.now() - datetime.timedelta(days=7),
                ph=8.2,
                temperature=25.4,
                ammonia=0,
                nitrite=0,
                nitrate=10.5,
                salinity=1.0256,
                alkalinity=8.4,
                calcium=425,
                magnesium=1340,
                phosphate=0.06,
                notes="Baseline reef reading.",
            )
            WaterTestRecord.objects.create(
                aquarium=reef,
                tested_at=timezone.now() - datetime.timedelta(days=1),
                ph=8.16,
                temperature=25.4,
                ammonia=0,
                nitrite=0,
                nitrate=16.4,
                salinity=1.0258,
                alkalinity=7.8,
                calcium=405,
                magnesium=None,
                phosphate=0.11,
                notes="Alk dipped slightly; Mg reagent depleted.",
            )
            Livestock.objects.create(
                aquarium=reef,
                livestock_type="fish",
                common_name="Ocellaris Clownfish Pair",
                scientific_name="Amphiprion ocellaris",
                quantity=2,
                date_introduced=datetime.date(2025, 3, 18),
                feeding_schedule="Twice daily mysis & marine pellets",
            )
            Equipment.objects.create(
                aquarium=reef,
                name="ReefLED Pro 160S Array",
                brand="AquaIllumination",
                category="lighting",
                wattage=185,
                purchase_date=datetime.date(2025, 2, 10),
                warranty_expiry=datetime.date(2027, 2, 10),
            )
            MaintenanceTask.objects.create(
                aquarium=reef,
                title="15% Reef Water Change (50L)",
                category="water_change",
                recurrence="biweekly",
                due_date=datetime.date.today() + datetime.timedelta(days=2),
            )
            Expense.objects.create(
                aquarium=reef,
                title="Tropic Marin Pro Reef Salt (25kg)",
                category="maintenance",
                amount=96.00,
                expense_date=datetime.date.today() - datetime.timedelta(days=10),
                vendor="Bulk Reef Supply",
            )
            JournalEntry.objects.create(
                aquarium=reef,
                title="Six-Month SPS & Coralline Encrustation Milestone",
                entry_date=datetime.date.today() - datetime.timedelta(days=3),
                observation_type="growth",
                content="Strong coralline coverage and rapid Acropora branch extension.",
            )

        self.stdout.write(self.style.SUCCESS("Seeded AquaTrack demo account (demo_aquarist), configs, species, and 3 sample aquariums."))
