import io
import qrcode
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from email.mime.image import MIMEImage

def send_ticket_email(booking):
    """
    Mengirim e-tiket HTML + QR Code tajam ke email pemesan via Mailtrap/SMTP
    """
    user_email = booking.user.email
    subject = f"[CINEMA APP] E-Tiket Anda #{booking.order_id}"

    # 1. Konfigurasi QR Code Tajam dengan Error Correction Tinggi (H = 30% tolerance)
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,  # Toleransi eror tinggi agar gampang di-scan
        box_size=10,  # Ukuran modul/kotak lebih besar & presisi
        border=4,     # Quiet zone (margin putih) standar QR Code
    )
    qr.add_data(str(booking.order_id))
    qr.make(fit=True)
    
    # Buat gambar dengan warna murni (Hitam #000000 & Putih #FFFFFF)
    qr_img = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    qr_img.save(buffer, format='PNG')
    qr_data = buffer.getvalue()

    # 2. Ambil daftar kursi
    if hasattr(booking, 'booking_seats'):
        seats_list = [bs.seat.seat_number for bs in booking.booking_seats.all()]
        seats_str = ", ".join(seats_list) if seats_list else "-"
    else:
        seats_str = "-"

    # 3. Template HTML Email
    html_content = f"""
    <html>
      <body style="font-family: Arial, sans-serif; background-color: #121212; color: #ffffff; padding: 20px;">
        <div style="max-width: 500px; margin: auto; background-color: #1e1e1e; border-radius: 8px; padding: 20px; border: 1px solid #333;">
          <h2 style="color: #ffc107; text-align: center; margin-bottom: 5px;">CINEMA APP</h2>
          <p style="text-align: center; color: #aaa; font-size: 14px; margin-top: 0;">E-Tiket Resmi</p>
          <hr style="border-color: #333;" />
          
          <p>Halo <strong>{booking.user.username}</strong>, pembayaran tiket Anda telah dikonfirmasi!</p>
          
          <table style="width: 100%; margin: 15px 0; color: #fff; font-size: 14px;">
            <tr><td style="padding: 4px 0;"><strong>Order ID:</strong></td><td>#{booking.order_id}</td></tr>
            <tr><td style="padding: 4px 0;"><strong>Film:</strong></td><td>{booking.showtime.movie.title}</td></tr>
            <tr><td style="padding: 4px 0;"><strong>Studio:</strong></td><td>{booking.showtime.studio.name if booking.showtime.studio else "Studio"}</td></tr>
            <tr><td style="padding: 4px 0;"><strong>Kursi:</strong></td><td style="color: #ffc107;">{seats_str}</td></tr>
            <tr><td style="padding: 4px 0;"><strong>Total Bayar:</strong></td><td>Rp {int(booking.total_amount):,}</td></tr>
          </table>

          <div style="text-align: center; margin-top: 20px; background: #ffffff; padding: 20px; border-radius: 8px;">
            <p style="color: #000000; margin: 0 0 10px 0; font-weight: bold; font-size: 14px;">Tunjukkan QR Code ini ke Petugas:</p>
            <!-- image-rendering: pixelated dipasang agar gambar tidak diburamkan oleh browser/email client -->
            <img src="cid:qrcode_image" alt="QR Code Tiket" width="220" height="220" style="width: 220px; height: 220px; display: block; margin: 0 auto; image-rendering: pixelated; image-rendering: crisp-edges;" />
          </div>

          <p style="font-size: 12px; color: #888; text-align: center; margin-top: 20px;">
            Terima kasih telah memesan tiket di Cinema App. Selamat menonton!
          </p>
        </div>
      </body>
    </html>
    """

    # 4. Rakit dan Kirim Email
    msg = EmailMultiAlternatives(
        subject=subject,
        body=f"E-Tiket #{booking.order_id} untuk film {booking.showtime.movie.title}",
        from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'Cinema Pass <noreply@cinemapas.com>'),
        to=[user_email]
    )
    msg.attach_alternative(html_content, "text/html")

    # Embed QR Code sebagai gambar inline
    mime_image = MIMEImage(qr_data)
    mime_image.add_header('Content-ID', '<qrcode_image>')
    msg.attach(mime_image)

    msg.send()