from django.contrib import admin
from .models import Movie, Studio, Showtime, Seat

class ShowtimeInline(admin.TabularInline):
    model = Showtime
    extra = 1  # Menyediakan 1 form otomatis untuk isi Studio & Jam Tayang

@admin.register(Movie)
class MovieAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'duration_minutes', 'price')
    search_fields = ('title',)
    inlines = [ShowtimeInline]  
@admin.register(Studio)
class StudioAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'capacity')
    search_fields = ('name',)

@admin.register(Showtime)
class ShowtimeAdmin(admin.ModelAdmin):
    list_display = ('id', 'movie', 'studio', 'show_time')
    list_filter = ('studio', 'show_time')

@admin.register(Seat)
class SeatAdmin(admin.ModelAdmin):
    list_display = ('id', 'movie', 'seat_number', 'is_booked')
    list_filter = ('movie', 'is_booked')