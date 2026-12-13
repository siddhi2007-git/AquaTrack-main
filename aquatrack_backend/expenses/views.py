from django.db.models import Sum
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from aquariums.models import Aquarium
from aquatrack_backend.permissions import IsOwner
from .models import Expense


class ExpenseSerializer(serializers.ModelSerializer):
    aquarium_id = serializers.PrimaryKeyRelatedField(source="aquarium", queryset=Aquarium.objects.all())

    class Meta:
        model = Expense
        fields = [
            "id",
            "aquarium_id",
            "title",
            "category",
            "amount",
            "currency",
            "expense_date",
            "vendor",
            "notes",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_aquarium_id(self, aquarium):
        request = self.context.get("request")
        if request and aquarium.owner != request.user:
            raise serializers.ValidationError("You can only log expenses for your own aquariums.")
        return aquarium


class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]
    filterset_fields = ["aquarium", "category"]

    def get_queryset(self):
        return Expense.objects.filter(aquarium__owner=self.request.user).select_related("aquarium")

    @action(detail=False, methods=["get"])
    def summary(self, request):
        qs = self.filter_queryset(self.get_queryset())
        total = qs.aggregate(total=Sum("amount"))["total"] or 0
        by_category = list(qs.values("category").annotate(total=Sum("amount")).order_by("-total"))
        return Response({"total": total, "by_category": by_category})
