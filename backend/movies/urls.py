from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    MovieViewSet, 
    ShowtimeViewSet, 
    ShowtimeSeatsView, 
    StudioViewSet,
    get_seats_by_movie,
    get_all_users,
    get_dashboard_stats
)

# 1. Inisialisasi Router
router = DefaultRouter()

# 2. Register route berspesifik/sub-path DULU
router.register('studio', StudioViewSet, basename='studio')
router.register('showtimes', ShowtimeViewSet, basename='showtime')

# 3. Register route utama (prefix kosong) DI PALING BAWAH ROUTER
router.register('', MovieViewSet, basename='movie')

urlpatterns = [
    # 4. PATH MANUAL SANGAT WAJIB DITARUH DI ATAS include(router.urls)
    path('showtimes/<int:showtime_id>/seats/', ShowtimeSeatsView.as_view(), name='showtime-seats'),
    path('<int:movie_id>/seats/', get_seats_by_movie, name='movie-seats'),
    path('admin/users/', get_all_users, name='admin-users'),
    path('dashboard-stats/', get_dashboard_stats, name='dashboard-stats'),
    
    path('', include(router.urls)),
]