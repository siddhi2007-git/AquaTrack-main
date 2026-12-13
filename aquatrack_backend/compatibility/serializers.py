from rest_framework import serializers
from .models import Species


class SpeciesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Species
        fields = "__all__"


class CompatibilityRequestSerializer(serializers.Serializer):
    species_a = serializers.IntegerField()
    species_b = serializers.IntegerField()
