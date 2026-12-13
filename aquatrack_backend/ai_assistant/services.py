from django.conf import settings
from google import genai
from google.genai import types
from aquariums.models import Aquarium

SYSTEM_INSTRUCTION = """You are AquaTrack Copilot, a careful aquarium chemistry and husbandry specialist.
Rules you must strictly follow:
1. Only analyze the aquarium readings, livestock, equipment, and maintenance tasks provided in the context.
2. Never invent or fabricate missing water test measurements; explicitly flag missing parameters instead.
3. Never prescribe aggressive or unsafe chemical dosing recipes. Recommend verifying reagents, performing gradual temperature- and salinity-matched water changes, and consulting manufacturer dosing calculators.
4. Tailor every target range strictly to the aquarium category (freshwater, saltwater, or reef).
5. Keep responses structured, clear, and concise."""


def build_aquarium_context(aquarium: Aquarium) -> str:
    tests = list(aquarium.water_tests.order_by("-tested_at")[:6])
    livestock = list(aquarium.livestock.all()[:20])
    tasks = list(aquarium.maintenance_tasks.exclude(status="completed")[:10])

    lines = [
        f"Aquarium: {aquarium.name}",
        f"Category: {aquarium.category} | Volume: {aquarium.volume_liters} L | Setup: {aquarium.setup_date}",
        f"Description: {aquarium.description or 'N/A'}",
        "",
        f"Recent Water Tests ({len(tests)} most recent):",
    ]
    if not tests:
        lines.append("- No water tests recorded yet.")
    else:
        for t in tests:
            lines.append(
                f"- {t.tested_at:%Y-%m-%d}: pH={t.ph}, Temp={t.temperature}{t.temperature_unit}, "
                f"NH3={t.ammonia}, NO2={t.nitrite}, NO3={t.nitrate}, Salinity={t.salinity}{t.salinity_unit}, "
                f"Alk={t.alkalinity}, Ca={t.calcium}, Mg={t.magnesium}, PO4={t.phosphate} | Notes: {t.notes}"
            )

    lines.append("")
    lines.append(f"Livestock ({len(livestock)} groups):")
    for lv in livestock:
        lines.append(
            f"- {lv.common_name} ({lv.scientific_name}) x{lv.quantity} [{lv.livestock_type}, {lv.quarantine_status}]"
        )

    lines.append("")
    lines.append(f"Open Maintenance Tasks ({len(tasks)}):")
    for task in tasks:
        lines.append(f"- [{task.status}] {task.title} (due {task.due_date}, {task.recurrence})")

    return "\n".join(lines)


def query_gemini_copilot(aquarium: Aquarium, user_message: str) -> tuple[str, str]:
    api_key = getattr(settings, "GEMINI_API_KEY", "")
    model_name = getattr(settings, "GEMINI_MODEL", "gemini-2.5-flash")

    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured in the server environment variables."
        )

    context_block = build_aquarium_context(aquarium)
    full_prompt = f"AQUARIUM CONTEXT:\n{context_block}\n\nUSER QUESTION:\n{user_message}"

    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=model_name,
        contents=full_prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
        ),
    )
    text = (response.text or "").strip()
    if not text:
        raise RuntimeError("Gemini returned an empty response.")
    return text, model_name
