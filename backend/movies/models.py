from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

class Movie(models.Model):
    STATUS_CHOICES = (
        ('now_showing', 'Now Showing'),
        ('coming_soon', 'Coming Soon'),
    )

    title = models.CharField(max_length=255)
    description = models.TextField()
    duration_minutes = models.IntegerField()
    price = models.DecimalField(max_digits=12, decimal_places=2)
    poster_url = models.URLField(blank=True, null=True)
    poster = models.ImageField(upload_to='posters/', null=True, blank=True)
    status = models.CharField(
        max_length=20, 
        choices=STATUS_CHOICES, 
        default='now_showing'
    )

    def __str__(self):
        return self.title


class Studio(models.Model):
    name = models.CharField(max_length=50) # Contoh: Studio 1
    capacity = models.IntegerField(default=50)

    def __str__(self):
        return self.name


class Seat(models.Model):
    movie = models.ForeignKey(Movie, on_delete=models.CASCADE, related_name='seats')
    seat_number = models.CharField(max_length=10) # Contoh: "A1", "A2"
    is_booked = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.movie.title} - {self.seat_number}"


class Showtime(models.Model):
    movie = models.ForeignKey(Movie, on_delete=models.CASCADE, related_name='showtimes')
    studio = models.ForeignKey(Studio, on_delete=models.CASCADE, related_name='showtimes')
    show_time = models.DateTimeField()

    def __str__(self):
        return f"{self.movie.title} | {self.studio.name} | {self.show_time.strftime('%Y-%m-%d %H:%M')}"

    # Tambahkan properti ini
    @property
    def is_expired(self):
        return self.show_time < timezone.now()


# Signal 1: Buat kursi otomatis saat film baru dibuat
@receiver(post_save, sender=Movie)
def create_seats_for_new_movie(sender, instance, created, **kwargs):
    if created:
        new_seats = []
        for row in ['A', 'B', 'C']:
            for num in range(1, 6):
                new_seats.append(
                    Seat(
                        movie=instance,
                        seat_number=f"{row}{num}",
                        is_booked=False
                    )
                )
        Seat.objects.bulk_create(new_seats)


# Signal 2: Hapus jadwal tayang jika status film diubah ke Coming Soon
@receiver(post_save, sender=Movie)
def clean_showtimes_on_coming_soon(sender, instance, **kwargs):
    if instance.status == 'coming_soon':
        instance.showtimes.all().delete()