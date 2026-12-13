from rest_framework import permissions, serializers, status, viewsets
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from aquariums.models import Aquarium
from .models import AIConversation, AIMessage
from .services import query_gemini_copilot


class AIMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIMessage
        fields = ["id", "role", "content", "model_used", "created_at"]


class AIConversationSerializer(serializers.ModelSerializer):
    messages = AIMessageSerializer(many=True, read_only=True)

    class Meta:
        model = AIConversation
        fields = ["id", "aquarium", "title", "messages", "created_at", "updated_at"]


class CopilotChatRequestSerializer(serializers.Serializer):
    aquarium_id = serializers.IntegerField()
    message = serializers.CharField(max_length=2000)


class CopilotChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_copilot"

    def post(self, request):
        req_ser = CopilotChatRequestSerializer(data=request.data)
        req_ser.is_valid(raise_exception=True)

        aquarium = Aquarium.objects.filter(
            pk=req_ser.validated_data["aquarium_id"],
            owner=request.user,
        ).first()
        if not aquarium:
            return Response(
                {"detail": "Aquarium not found or does not belong to your account."},
                status=status.HTTP_404_NOT_FOUND,
            )

        user_text = req_ser.validated_data["message"].strip()
        conversation, _ = AIConversation.objects.get_or_create(
            user=request.user,
            aquarium=aquarium,
            defaults={"title": f"{aquarium.name} Copilot"},
        )
        AIMessage.objects.create(conversation=conversation, role="user", content=user_text)

        try:
            reply_text, model_used = query_gemini_copilot(aquarium, user_text)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as exc:
            return Response(
                {"detail": f"Upstream Gemini API error: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        assistant_msg = AIMessage.objects.create(
            conversation=conversation,
            role="assistant",
            content=reply_text,
            model_used=model_used,
        )
        return Response(
            {
                "conversation_id": conversation.id,
                "reply": assistant_msg.content,
                "model_used": model_used,
                "created_at": assistant_msg.created_at,
            },
            status=status.HTTP_200_OK,
        )


class AIConversationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AIConversationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["aquarium"]

    def get_queryset(self):
        return AIConversation.objects.filter(user=self.request.user).prefetch_related("messages")
