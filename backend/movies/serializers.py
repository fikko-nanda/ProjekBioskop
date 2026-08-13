from rest_framework import serializers
from .models import Movie, Studio, Seat, Showtime

class StudioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Studio
        fields = '__all__'

class SeatSerializer(serializers.ModelSerializer):
    class Meta:
        model = Seat
        fields = ['id', 'seat_number', 'is_booked']

class ShowtimeSerializer(serializers.ModelSerializer):
    movie_title = serializers.ReadOnlyField(source='movie.title')
    studio_name = serializers.ReadOnlyField(source='studio.name')
    price = serializers.ReadOnlyField(source='movie.price')

    class Meta:
        model = Showtime
        fields = ('id', 'movie', 'movie_title', 'studio', 'studio_name', 'show_time', 'price','is_expired')

class MovieSerializer(serializers.ModelSerializer):
    poster = serializers.ImageField(required=False, allow_null=True)
    # Cukup deklarasikan seperti ini tanpa menambahkan parameter source='showtimes'
    showtimes = ShowtimeSerializer(many=True, read_only=True)

    class Meta:
        model = Movie
        fields = '__all__'