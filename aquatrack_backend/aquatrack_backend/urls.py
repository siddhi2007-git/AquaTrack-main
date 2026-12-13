from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connection
from django.urls import include, path, re_path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework import status as http_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def root_status(_request):
    return Response(
        {
            "service": "aquatrack_backend",
            "status": "ok",
            "health": "/api/health/",
            "docs": "/api/docs/",
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(_request):
    db_ok = True
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:
        db_ok = False

    payload = {
        "status": "ok" if db_ok else "degraded",
        "service": "aquatrack_backend",
        "database": "connected" if db_ok else "unavailable",
        "ai_configured": bool(getattr(settings, "GEMINI_API_KEY", "")),
    }
    return Response(
        payload,
        status=http_status.HTTP_200_OK if db_ok else http_status.HTTP_503_SERVICE_UNAVAILABLE,
    )


urlpatterns = [
    path("", root_status, name="root-status"),
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    # OpenAPI / Swagger documentation
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    # 12 AquaTrack domain APIs
    path("api/auth/", include("accounts.urls")),
    path("api/aquariums/", include("aquariums.urls")),
    path("api/water-quality/", include("water_quality.urls")),
    path("api/livestock/", include("livestock.urls")),
    path("api/compatibility/", include("compatibility.urls")),
    path("api/maintenance/", include("maintenance.urls")),
    path("api/calculators/", include("calculators.urls")),
    path("api/equipment/", include("equipment.urls")),
    path("api/expenses/", include("expenses.urls")),
    path("api/journal/", include("journal.urls")),
    path("api/analytics/", include("analytics.urls")),
    path("api/ai/", include("ai_assistant.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    urlpatterns += [
        re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
    ]
