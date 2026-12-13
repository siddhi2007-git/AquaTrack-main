from django.contrib import admin
from .models import Notification, UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "experience_level", "preferred_temp_unit", "monthly_budget", "updated_at")
    search_fields = ("user__username", "user__email")


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("user", "severity", "title", "read", "created_at")
    list_filter = ("severity", "read")
