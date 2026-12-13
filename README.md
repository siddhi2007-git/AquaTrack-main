# AquaTrack — 3D AI-Powered Aquarium Intelligence Platform

AquaTrack is a full-stack aquarium intelligence platform for **Freshwater**, **Saltwater (FOWLR)**, and **Coral Reef** aquariums. It pairs an interactive Three.js / React Three Fiber 3D underwater web application (including an **Aquarium Digital Twin**, **AI Early Warning System**, **Smart What-If Lab**, and **Shareable QR Aquarium Passport**) with a modular 12-app **Python Django 5 + Django REST Framework + PostgreSQL** backend and server-side **Google Gemini AI** integration.

---

## Architecture Overview

- **Frontend (`/src`)**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios (in-memory JWT), Framer Motion (`motion/react`), Recharts, Three.js, React Three Fiber, Drei, and `qrcode`.
- **Backend (`/aquatrack_backend`)**: Python 3.12+, Django 5.x, Django REST Framework, PostgreSQL (`psycopg` + `dj-database-url`), SimpleJWT (with refresh rotation & blacklisting), `drf-spectacular` Swagger/OpenAPI docs, `django-cors-headers`, `/api/health/` DB+AI probe, and server-side Gemini AI via the official Python `google-genai` SDK.

---

## Local Development Setup

### Backend (`/aquatrack_backend`)
```bash
cd aquatrack_backend
python -m venv .venv
source .venv/bin/activate   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env        # Set DATABASE_URL (or local POSTGRES_*), DJANGO_DEBUG=True, GEMINI_API_KEY
python manage.py migrate
python manage.py seed_demo_data
python manage.py runserver 0.0.0.0:8000
```

### Frontend (`/`)
```bash
cp .env.example .env        # Set VITE_API_BASE_URL=http://127.0.0.1:8000
npm install
npm run dev
```

---

## Environment Configuration Notes

- **Database**: Set `DATABASE_URL` for PostgreSQL, or leave `DATABASE_URL` unset and configure `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT` for local PostgreSQL.
- **Security**: Keep `DJANGO_DEBUG=True` only for local development; provide a `DJANGO_SECRET_KEY` and explicit `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` outside debug mode.
- **Gemini AI**: Set `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) on the Django backend only; never expose private keys in frontend `VITE_*` variables.
