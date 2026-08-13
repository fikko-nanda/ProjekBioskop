from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from django.urls import path
from .views import (
    CustomTokenObtainPairView,
    RegisterView,
    ProfileView,
    UserListView,
    AdminUserDetailView,
    RequestPasswordResetView,
    PasswordResetConfirmView
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', CustomTokenObtainPairView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('me/', ProfileView.as_view(), name='profile'),
    path('admin/users/', UserListView.as_view(), name='admin-users-list'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(), name='admin-user-detail'),

    # Endpoint Lupa Password
    path('forgot-password/', RequestPasswordResetView.as_view(), name='forgot-password'),
    path('reset-password/', PasswordResetConfirmView.as_view(), name='reset-password-confirm'),
]