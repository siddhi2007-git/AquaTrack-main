from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import Notification, UserProfile


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    experience_level = serializers.ChoiceField(
        choices=UserProfile.EXPERIENCE_CHOICES, default="intermediate", write_only=True
    )

    class Meta:
        model = User
        fields = ["username", "email", "password", "first_name", "last_name", "experience_level"]

    def create(self, validated_data):
        exp = validated_data.pop("experience_level", "intermediate")
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
        )
        UserProfile.objects.create(user=user, experience_level=exp)
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name")
    last_name = serializers.CharField(source="user.last_name")
    date_joined = serializers.DateTimeField(source="user.date_joined", read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "experience_level",
            "preferred_temp_unit",
            "preferred_volume_unit",
            "monthly_budget",
            "bio",
            "date_joined",
        ]

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})
        if user_data:
            for attr, val in user_data.items():
                setattr(instance.user, attr, val)
            instance.user.save(update_fields=list(user_data.keys()))
        return super().update(instance, validated_data)


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "aquarium_id", "severity", "title", "message", "read", "created_at"]
        read_only_fields = ["id", "created_at"]
