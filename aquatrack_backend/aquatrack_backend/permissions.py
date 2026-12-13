from rest_framework.permissions import BasePermission


class IsOwner(BasePermission):
    """Restrict access strictly to records owned by request.user."""

    def has_object_permission(self, request, view, obj):
        if hasattr(obj, "owner"):
            return obj.owner == request.user
        if hasattr(obj, "user"):
            return obj.user == request.user
        if hasattr(obj, "aquarium") and hasattr(obj.aquarium, "owner"):
            return obj.aquarium.owner == request.user
        return False
