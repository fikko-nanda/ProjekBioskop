import string
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from django.db.models import Q
from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.pagination import PageNumberPagination
from django.utils import timezone
from django.db.models import Prefetch

from bookings.models import Booking, BookingSeat
from .models import Movie, Studio, Showtime, Seat
from .serializers import MovieSerializer, StudioSerializer, ShowtimeSerializer, SeatSerializer


# Class Paginasi Standar (10 Data per Halaman)
class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'


# Helper function untuk membuat kursi
def create_seats_for_movie(movie, capacity=15):
    seats_per_row = 10
    
    # Ambil semua nomor kursi yang sudah ada di database untuk film ini
    existing_seat_numbers = set(
        Seat.objects.filter(movie=movie).values_list('seat_number', flat=True)
    )

    # Buat daftar seluruh nomor kursi yang SEHARUSNYA ada sesuai kapasitas studio
    target_seat_numbers = []
    for i in range(capacity):
        row_idx = i // seats_per_row
        col_num = (i % seats_per_row) + 1
        row_letter = string.ascii_uppercase[row_idx] if row_idx < 26 else f"R{row_idx+1}"
        target_seat_numbers.append(f"{row_letter}{col_num}")

    # Cari nomor kursi mana yang belum ada di database, lalu buatkan
    seats_to_create = [
        Seat(movie=movie, seat_number=seat_num, is_booked=False)
        for seat_num in target_seat_numbers
        if seat_num not in existing_seat_numbers
    ]

    if seats_to_create:
        Seat.objects.bulk_create(seats_to_create)


class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.is_authenticated and getattr(request.user, 'role', '') == 'admin'


class MovieViewSet(viewsets.ModelViewSet):
    serializer_class = MovieSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        queryset = Movie.objects.all().order_by('-id')
        search_query = self.request.query_params.get('search', None)
        genre_query = self.request.query_params.get('genre', None)

        # 1. Cek apakah user saat ini adalah admin/staff
        is_admin = self.request.user.is_authenticated and self.request.user.is_staff

        # 2. Jika bukan admin (pengunjung biasa), filter jadwal tayang yang sudah lewat
        if not is_admin:
            now = timezone.now()
            # Ambil jadwal yang waktunya lebih besar atau sama dengan saat ini
            active_showtimes = Showtime.objects.filter(show_time__gte=now)
            
            # Prefetch jadwal yang aktif saja ke dalam data movie
            # CATATAN: Ganti 'showtimes' menjadi 'showtime_set' jika Anda tidak mengatur related_name di models.py
            queryset = queryset.prefetch_related(
                Prefetch('showtimes', queryset=active_showtimes)
            )

        if search_query:
            queryset = queryset.filter(
                Q(title__icontains=search_query) | Q(description__icontains=search_query)
            )
        if genre_query:
            queryset = queryset.filter(genre__iexact=genre_query)

        return queryset


class StudioViewSet(viewsets.ModelViewSet):
    queryset = Studio.objects.all()
    serializer_class = StudioSerializer
    permission_classes = [permissions.AllowAny]


class ShowtimeViewSet(viewsets.ModelViewSet):
    # Hapus 'queryset = Showtime.objects.all()' karena kita akan mendefinisikan get_queryset
    serializer_class = ShowtimeSerializer

    def get_queryset(self):
        queryset = Showtime.objects.all()
        
        # Sembunyikan jadwal tayang lama untuk pengunjung biasa di endpoint ini juga
        is_admin = self.request.user.is_authenticated and self.request.user.is_staff
        if not is_admin:
            now = timezone.now()
            queryset = queryset.filter(show_time__gte=now)
            
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        showtime = serializer.save()

        capacity = showtime.studio.capacity if showtime.studio else 15
        create_seats_for_movie(showtime.movie, capacity)

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class ShowtimeSeatsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, showtime_id):
        showtime = Showtime.objects.filter(id=showtime_id).first()

        if not showtime:
            showtime = Showtime.objects.filter(movie_id=showtime_id).first()

        if not showtime:
            return Response({'error': 'Jadwal tayang untuk film ini tidak ditemukan'}, status=status.HTTP_404_NOT_FOUND)

        capacity = showtime.studio.capacity if showtime.studio else 15
        create_seats_for_movie(showtime.movie, capacity)

        seats = Seat.objects.filter(movie=showtime.movie)

        booked_seat_ids = []
        try:
            booked_seat_ids = list(
                BookingSeat.objects.filter(
                    booking__showtime=showtime,
                    booking__status__in=['paid', 'pending']
                ).values_list('seat_id', flat=True)
            )
        except Exception:
            pass

        seat_data = [
            {
                'id': seat.id,
                'seat_number': seat.seat_number,
                'is_available': seat.id not in booked_seat_ids
            }
            for seat in seats
        ]

        return Response({
            'showtime_id': showtime.id,
            'studio': showtime.studio.name if showtime.studio else "Studio",
            'seats': seat_data
        })


class MovieListCreateView(APIView):
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def post(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Akses ditolak'}, status=status.HTTP_403_FORBIDDEN)

        serializer = MovieSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            movie = serializer.save()
            create_seats_for_movie(movie, capacity=15)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_seats_by_movie(request, movie_id):
    movie = get_object_or_404(Movie, pk=movie_id)

    showtime = Showtime.objects.filter(movie=movie).first()
    capacity = showtime.studio.capacity if (showtime and showtime.studio) else 15

    create_seats_for_movie(movie, capacity)

    seats = Seat.objects.filter(movie=movie)
    serializer = SeatSerializer(seats, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_users(request):
    if not request.user.is_staff:
        return Response({'error': 'Akses khusus admin'}, status=status.HTTP_403_FORBIDDEN)

    users = User.objects.all().values('id', 'username', 'email', 'date_joined', 'is_staff')
    return Response(users)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_dashboard_stats(request):
    total_movies = Movie.objects.count()
    
    # Menghitung jadwal tayang aktif hanya untuk film dengan status 'now_showing'
    active_showtimes = Showtime.objects.filter(
        movie__status__in=['now_showing', 'showing', 'NOW_SHOWING', 'SHOWING']
    ).count()

    return Response({
        'total_movies': total_movies,
        'active_showtimes': active_showtimes
    })