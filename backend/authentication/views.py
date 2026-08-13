from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail

from .serializers import RegisterSerializer, UserSerializer

User = get_user_model()


# Custom Permission agar DRF mengecek role == 'admin' atau is_staff
class IsAdminRole(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user 
            and request.user.is_authenticated 
            and (getattr(request.user, 'role', '') == 'admin' or request.user.is_staff)
        )


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['role'] = getattr(self.user, 'role', 'user')
        data['username'] = self.user.username
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class ProfileView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


# --- PAGINASI KHUSUS USER ---
class UserPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class UserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]
    pagination_class = UserPagination

    def get_queryset(self):
        queryset = User.objects.all().order_by('-id')
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                username__icontains=search
            ) | queryset.filter(
                email__icontains=search
            )
        return queryset


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]


# --- FITUR LUPA & RESET PASSWORD ---

class RequestPasswordResetView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        user = User.objects.filter(email=email).first()

        if user:
            token = PasswordResetTokenGenerator().make_token(user)
            uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
            
            # Link ke Frontend React
            reset_url = f"http://localhost:5173/reset-password/{uidb64}/{token}"
            
            send_mail(
                subject='Reset Password Akun Cinema Pass',
                message=f'Halo {user.username},\n\nKlik tautan berikut untuk mengatur ulang password Anda:\n{reset_url}\n\nLink ini hanya berlaku sementara.',
                from_email='Cinema Pass VIP <noreply@cinemapas.com>',
                recipient_list=[email],
                fail_silently=False,
            )

        return Response(
            {"message": "Jika email terdaftar, instruksi reset password telah dikirim ke Mailtrap."},
            status=status.HTTP_200_OK
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        uidb64 = request.data.get('uidb64')
        token = request.data.get('token')
        new_password = request.data.get('new_password')

        if not uidb64 or not token or not new_password:
            return Response(
                {"error": "Data request tidak lengkap."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"error": "Link reset password tidak valid."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        if PasswordResetTokenGenerator().check_token(user, token):
            user.set_password(new_password)
            user.save()
            return Response(
                {"message": "Password berhasil diperbarui! Silakan login kembali."}, 
                status=status.HTTP_200_OK
            )

        return Response(
            {"error": "Token sudah kedaluwarsa atau tidak valid."}, 
            status=status.HTTP_400_BAD_REQUEST
        )