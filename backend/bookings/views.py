import uuid
import requests
import midtransclient
from datetime import datetime
from django.conf import settings
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from .models import Booking, BookingSeat
from movies.models import Showtime, Seat
from midtransclient import Snap
from .email_services import send_ticket_email


# Helper function untuk mengecek status transaksi langsung ke Midtrans API
def sync_booking_status_with_midtrans(booking):
    if booking.status != Booking.Status.PENDING:
        return booking.status

    try:
        core = midtransclient.CoreApi(
            is_production=getattr(settings, 'MIDTRANS_IS_PRODUCTION', False),
            server_key=getattr(settings, 'MIDTRANS_SERVER_KEY', ''),
            client_key=getattr(settings, 'MIDTRANS_CLIENT_KEY', '')
        )
        status_response = core.transactions.status(booking.order_id)
        transaction_status = status_response.get('transaction_status')
        fraud_status = status_response.get('fraud_status')

        if transaction_status in ['capture', 'settlement', 'success']:
            if transaction_status == 'capture' and fraud_status == 'challenge':
                booking.status = Booking.Status.PENDING
            else:
                booking.status = Booking.Status.PAID
                # Kirim Email Tiket saat status berubah jadi PAID
                try:
                    send_ticket_email(booking)
                except Exception as e:
                    print(f"Gagal mengirim email sync: {e}")

            booking.save()
        elif transaction_status in ['cancel', 'deny', 'expire']:
            booking.status = 'expire'
            booking.save()
    except Exception as e:
        err_msg = str(e)
        if '404' in err_msg or "doesn't exist" in err_msg:
            booking.status = 'expire'
            booking.save()
        print(f"Gagal sync status Midtrans untuk {booking.order_id}: {err_msg}")

    return booking.status


# Custom Permission agar mengecek role == 'admin' ATAU is_staff == True
class IsAdminRole(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user 
            and request.user.is_authenticated 
            and (getattr(request.user, 'role', '') == 'admin' or request.user.is_staff)
        )


class CheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        snap = midtransclient.Snap(
            is_production=getattr(settings, 'MIDTRANS_IS_PRODUCTION', False),
            server_key=getattr(settings, 'MIDTRANS_SERVER_KEY', ''),
            client_key=getattr(settings, 'MIDTRANS_CLIENT_KEY', '')
        )

        showtime_id = request.data.get('showtime_id')
        seat_ids = request.data.get('seat_ids', [])

        if not seat_ids:
            return Response({'error': 'Pilih minimal satu kursi'}, status=status.HTTP_400_BAD_REQUEST)

        showtime = Showtime.objects.filter(id=showtime_id).first()
        if not showtime:
            showtime = Showtime.objects.filter(movie_id=showtime_id).first()

        if not showtime:
            return Response({'error': 'Jadwal/Jam tayang untuk film ini belum dibuat'}, status=status.HTTP_404_NOT_FOUND)

        # Cek ketersediaan kursi (Termasuk status checked_in)
        existing_booking_seats = BookingSeat.objects.filter(
            booking__showtime=showtime,
            seat_id__in=seat_ids,
            booking__status__in=['paid', 'pending', 'checked_in']
        )
        if existing_booking_seats.exists():
            return Response({'error': 'Salah satu kursi sudah dipesan orang lain'}, status=status.HTTP_400_BAD_REQUEST)

        total_price = int(showtime.movie.price) * len(seat_ids)
        order_id = f"TRX-{uuid.uuid4().hex[:8].upper()}"

        booking = Booking.objects.create(
            order_id=order_id,
            user=request.user,
            showtime=showtime,
            total_amount=total_price,
            status=Booking.Status.PENDING
        )

        for seat_id in seat_ids:
            BookingSeat.objects.create(booking=booking, seat_id=seat_id)

        user_email = request.user.email if request.user.email else "user@example.com"
        user_name = request.user.username if request.user.username else "User Bioskop"

        current_time = timezone.localtime(timezone.now()).strftime("%Y-%m-%d %H:%M:%S %z")

        params = {
            "transaction_details": {
                "order_id": order_id,
                "gross_amount": total_price
            },
            "callbacks": {
                "finish": "http://localhost:5173/profile"
            },
            "custom_expiry": {
                "order_time": current_time,
                "expiry_duration": 8,
                "unit": "minute"
            },
            "customer_details": {
                "first_name": user_name,
                "email": user_email
            }
        }

        try:
            transaction = snap.create_transaction(params)
            booking.snap_token = transaction['token']
            booking.save()

            return Response({
                'order_id': order_id,
                'snap_token': transaction['token'],
                'redirect_url': transaction['redirect_url']
            })
        except (requests.exceptions.RequestException, Exception) as e:
            booking.delete()
            return Response(
                {'error': 'Koneksi ke Midtrans gagal/timeout. Pastikan internet.'}, 
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )


class CheckStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, order_id):
        try:
            booking = Booking.objects.get(order_id=order_id, user=request.user)
            updated_status = sync_booking_status_with_midtrans(booking)
            return Response({'order_id': order_id, 'status': updated_status})
        except Booking.DoesNotExist:
            return Response({'error': 'Pemesanan tidak ditemukan'}, status=status.HTTP_404_NOT_FOUND)


# Endpoint untuk membatalkan pesanan & membebaskan kursi
class CancelBookingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, order_id):
        try:
            booking = Booking.objects.get(order_id=order_id, user=request.user)
            booking.delete()  # Hapus booking (otomatis menghapus BookingSeat & membebaskan kursi)
            return Response(
                {'message': 'Transaksi dibatalkan dan kursi berhasil dikosongkan.'},
                status=status.HTTP_200_OK
            )
        except Booking.DoesNotExist:
            return Response(
                {'error': 'Transaksi tidak ditemukan atau sudah dibatalkan.'},
                status=status.HTTP_404_NOT_FOUND
            )


class MidtransWebhookView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        data = request.data
        order_id = data.get('order_id')
        transaction_status = data.get('transaction_status')
        fraud_status = data.get('fraud_status')

        try:
            booking = Booking.objects.get(order_id=order_id)
        except Booking.DoesNotExist:
            return Response({'error': 'Pemesanan tidak ditemukan'}, status=status.HTTP_404_NOT_FOUND)

        if transaction_status in ['capture', 'settlement', 'success']:
            if transaction_status == 'capture' and fraud_status == 'challenge':
                booking.status = Booking.Status.PENDING
            else:
                # Cegah pengiriman email ganda jika sudah PAID
                is_newly_paid = booking.status != Booking.Status.PAID
                booking.status = Booking.Status.PAID
                
                if is_newly_paid:
                    try:
                        send_ticket_email(booking)
                    except Exception as e:
                        print(f"Gagal mengirim email webhook: {e}")

        elif transaction_status in ['cancel', 'deny', 'expire']:
            booking.status = 'expire'

        booking.save()
        return Response({'status': 'success'})


class UserBookingHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        bookings = Booking.objects.filter(user=request.user)\
            .select_related('showtime__movie', 'showtime__studio')\
            .order_by('-created_at')
        
        history_data = []

        for b in bookings:
            if hasattr(b, 'booking_seats'):
                seat_queryset = b.booking_seats.all()
            else:
                seat_queryset = b.bookingseat_set.all()

            seats = [bs.seat.seat_number for bs in seat_queryset]

            history_data.append({
                'order_id': b.order_id,
                'movie_title': b.showtime.movie.title,
                'studio': b.showtime.studio.name if b.showtime.studio else "Studio",
                'show_time': b.showtime.show_time,
                'duration_minutes': b.showtime.movie.duration_minutes,
                'seats': seats,
                'total_amount': b.total_amount,
                'status': b.status,
                'snap_token': b.snap_token,
                'created_at': b.created_at
            })

        return Response(history_data)


class AdminBookingHistoryView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        movie_id = request.query_params.get('movie_id')
        bookings = Booking.objects.select_related('user', 'showtime__movie', 'showtime__studio').order_by('-created_at')

        if movie_id:
            bookings = bookings.filter(showtime__movie_id=movie_id)

        history_data = []
        for b in bookings:
            if hasattr(b, 'booking_seats'):
                seat_queryset = b.booking_seats.all()
            else:
                seat_queryset = b.bookingseat_set.all()

            seats = [bs.seat.seat_number for bs in seat_queryset]

            history_data.append({
                'id': b.id,
                'order_id': b.order_id,
                'user_name': b.user.username,
                'user_email': b.user.email if b.user.email else '-',
                'movie_id': b.showtime.movie.id,
                'movie_title': b.showtime.movie.title,
                'studio': b.showtime.studio.name if b.showtime.studio else "Studio",
                'show_time': b.showtime.show_time,
                'duration_minutes': b.showtime.movie.duration_minutes,
                'seats': seats,
                'total_seats': len(seats),
                'total_amount': b.total_amount,
                'status': b.status,
                'created_at': b.created_at
            })

        return Response(history_data)


class AdminSyncSingleBookingView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, booking_id):
        try:
            booking = Booking.objects.get(id=booking_id)
            updated_status = sync_booking_status_with_midtrans(booking)
            return Response({
                'message': f'Status berhasil diperbarui menjadi {updated_status.upper()}',
                'status': updated_status
            }, status=status.HTTP_200_OK)
        except Booking.DoesNotExist:
            return Response({'error': 'Pemesanan tidak ditemukan'}, status=status.HTTP_404_NOT_FOUND)


class AdminApproveBookingView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, order_id):
        try:
            booking = Booking.objects.get(order_id=order_id)
            booking.status = Booking.Status.PAID  # Mengubah status menjadi PAID
            booking.save()

            # Kirim Email Tiket saat Admin menyetujui transaksi
            try:
                send_ticket_email(booking)
            except Exception as e:
                print(f"Gagal mengirim email admin approve: {e}")

            return Response(
                {'message': f'Transaksi {order_id} berhasil disetujui.'},
                status=status.HTTP_200_OK
            )
        except Booking.DoesNotExist:
            return Response(
                {'error': 'Transaksi tidak ditemukan'},
                status=status.HTTP_404_NOT_FOUND
            )


class AdminCancelBookingView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, order_id):
        try:
            booking = Booking.objects.get(order_id=order_id)
            booking.status = 'canceled'  # Mengubah status menjadi CANCELED
            booking.save()
            return Response(
                {'message': f'Transaksi {order_id} berhasil dibatalkan.'},
                status=status.HTTP_200_OK
            )
        except Booking.DoesNotExist:
            return Response(
                {'error': 'Transaksi tidak ditemukan'},
                status=status.HTTP_404_NOT_FOUND
            )


class CheckInTicketView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request):
        order_id = request.data.get('order_id')

        if not order_id:
            return Response({'error': 'Order ID wajib diisi.'}, status=status.HTTP_400_BAD_REQUEST)

        # Bersihkan karakter '#' atau spasi jika ada
        clean_order_id = str(order_id).replace('#', '').strip()

        try:
            booking = Booking.objects.select_related('showtime__movie', 'showtime__studio').get(order_id__iexact=clean_order_id)

            # 1. Cek apakah tiket sudah pernah di-scan
            if str(booking.status).lower() == 'checked_in':
                return Response(
                    {'error': f'⚠️ TIKET SUDAH DIGUNAKAN! Tiket #{clean_order_id} sudah pernah di-scan sebelumnya.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 2. Verifikasi status pembayaran tiket
            if booking.status not in [Booking.Status.PAID, 'paid']:
                return Response(
                    {'error': f'Tiket #{clean_order_id} tidak valid atau belum lunas (Status: {str(booking.status).upper()}).'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 3. Ubah status menjadi checked_in dan simpan ke database
            booking.status = 'checked_in'
            booking.save()

            # Mengambil daftar nomor kursi
            if hasattr(booking, 'booking_seats'):
                seat_queryset = booking.booking_seats.all()
            else:
                seat_queryset = booking.bookingseat_set.all()

            seats = [bs.seat.seat_number for bs in seat_queryset]

            booking_data = {
                'id': booking.id,
                'order_id': booking.order_id,
                'movie_title': booking.showtime.movie.title,
                'studio': booking.showtime.studio.name if booking.showtime.studio else "Studio",
                'show_time': booking.showtime.show_time,
                'seats': seats,
                'total_amount': booking.total_amount,
                'status': booking.status,
            }

            return Response({
                'message': f'Check-in berhasil untuk Order ID #{booking.order_id}!',
                'booking': booking_data
            }, status=status.HTTP_200_OK)

        except Booking.DoesNotExist:
            return Response(
                {'error': f'Tiket dengan Order ID #{clean_order_id} tidak ditemukan.'},
                status=status.HTTP_404_NOT_FOUND
            )