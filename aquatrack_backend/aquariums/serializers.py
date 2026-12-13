from rest_framework import serializers
from .models import Aquarium, AquariumImage, default_passport_privacy


class AquariumImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = AquariumImage
        fields = ["id", "aquarium", "image", "caption", "is_primary", "uploaded_at"]
        read_only_fields = ["id", "uploaded_at"]

    def validate_image(self, file_obj):
        if file_obj.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("Image size must not exceed 5 MB.")
        if not getattr(file_obj, "content_type", "").startswith("image/"):
            raise serializers.ValidationError("Only valid image uploads are permitted.")
        return file_obj


class PassportPrivacySerializer(serializers.Serializer):
    is_public = serializers.BooleanField(required=False)
    show_water_history = serializers.BooleanField(required=False)
    show_livestock = serializers.BooleanField(required=False)
    show_maintenance = serializers.BooleanField(required=False)
    show_equipment = serializers.BooleanField(required=False)
    show_owner_name = serializers.BooleanField(required=False)
    show_location = serializers.BooleanField(required=False)


class PassportSettingsUpdateSerializer(serializers.Serializer):
    is_public_passport = serializers.BooleanField(required=False)
    passport_privacy = PassportPrivacySerializer(required=False)


class AquariumSerializer(serializers.ModelSerializer):
    images = AquariumImageSerializer(many=True, read_only=True)

    class Meta:
        model = Aquarium
        fields = [
            "id",
            "name",
            "category",
            "length_cm",
            "width_cm",
            "height_cm",
            "volume_liters",
            "setup_date",
            "location",
            "description",
            "passport_token",
            "is_public_passport",
            "passport_privacy",
            "is_demo",
            "images",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "passport_token", "is_demo", "created_at", "updated_at"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        merged = default_passport_privacy()
        if isinstance(data.get("passport_privacy"), dict):
            merged.update(data["passport_privacy"])
        merged["is_public"] = bool(instance.is_public_passport)
        data["passport_privacy"] = merged
        return data
