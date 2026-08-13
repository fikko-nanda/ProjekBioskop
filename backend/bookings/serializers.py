from rest_framework import serializers
from .models import Booking, BookingSeat


class BookingSeatSerializer(serializers.ModelSerializer):
    seat_number = serializers.ReadOnlyField(source='seat.seat_number')

    class Meta:
        model = BookingSeat
        fields = ['id', 'seat', 'seat_number']


class BookingHistorySerializer(serializers.ModelSerializer):
    movie_title = serializers.ReadOnlyField(source='showtime.movie.title')
    studio = serializers.ReadOnlyField(source='showtime.studio.name')
    show_time = serializers.ReadOnlyField(source='showtime.show_time')
    duration_minutes = serializers.ReadOnlyField(source='showtime.movie.duration_minutes')
    seats = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            'id',
            'order_id',
            'movie_title',
            'studio',
            'show_time',
            'duration_minutes',
            'seats',
            'total_amount',
            'status',
            'snap_token',
            'created_at',
        ]

    def get_seats(self, obj):
        # Mengambil array nomor kursi (contoh: ["A1", "A2"])
        return [bs.seat.seat_number for bs in obj.booking_seats.all()]