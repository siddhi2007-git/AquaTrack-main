from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AIConversationViewSet, CopilotChatView

router = DefaultRouter()
router.register("conversations", AIConversationViewSet, basename="ai-conversation")

urlpatterns = [
    path("chat/", CopilotChatView.as_view(), name="ai-copilot-chat"),
    path("", include(router.urls)),
]
