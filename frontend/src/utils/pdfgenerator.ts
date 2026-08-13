import jsPDF from 'jspdf';
import QRCode from 'qrcode';

export interface TicketPDFData {
  orderId: string;
  movieTitle: string;
  studio: string;
  showTime: string;
  seats: string[] | string;
  totalAmount: number;
}

export const generateTicketPDF = async (ticket: TicketPDFData) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Ukuran & Posisi Kartu Tiket
  const x = 20;
  const y = 25;
  const width = 170;
  const height = 115;

  // 1. Background Kartu Utama (Border & Shadow)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(220, 220, 225);
  doc.roundedRect(x, y, width, height, 4, 4, 'FD');

  // 2. Header Banner Red (#e50914)
  doc.setFillColor(229, 9, 20);
  doc.roundedRect(x, y, width, 22, 4, 4, 'F');
  doc.rect(x, y + 16, width, 6, 'F'); // Menutup rounded bawah pada header

  // Teks Header
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('CINEMA E-TICKET', x + 10, y + 14);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('STATUS: LUNAS', x + width - 10, y + 14, { align: 'right' });

  // 3. Judul Film
  let currentY = y + 34;
  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(ticket.movieTitle.toUpperCase(), x + 10, currentY);

  currentY += 5;
  doc.setDrawColor(230, 230, 230);
  doc.line(x + 10, currentY, x + width - 10, currentY);

  // 4. Informasi Utama (Grid Layout)
  currentY += 10;

  // Format Tanggal & Jam
  const formattedDate = new Date(ticket.showTime).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Baris 1: Studio, Jam Tayang, & Kode Order
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120, 120, 120);
  doc.text('STUDIO', x + 10, currentY);
  doc.text('WAKTU TAYANG', x + 65, currentY);
  doc.text('KODE ORDER', x + 125, currentY);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 20);
  doc.text(ticket.studio, x + 10, currentY + 6);
  doc.text(formattedDate, x + 65, currentY + 6);
  doc.text(`#${ticket.orderId}`, x + 125, currentY + 6);

  // Baris 2: Nomor Kursi & Total Pembayaran
  currentY += 18;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120, 120, 120);
  doc.text('NOMOR KURSI', x + 10, currentY);
  doc.text('TOTAL BAYAR', x + 125, currentY);

  // Box Highlight Nomor Kursi
  const seatsText = Array.isArray(ticket.seats) ? ticket.seats.join(', ') : ticket.seats;
  doc.setFillColor(245, 245, 247);
  doc.roundedRect(x + 10, currentY + 2, 100, 12, 2, 2, 'F');

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(229, 9, 20);
  doc.text(seatsText, x + 14, currentY + 10);

  // Nominal Total
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 20);
  const formattedAmount = `Rp ${Number(ticket.totalAmount).toLocaleString('id-ID')}`;
  doc.text(formattedAmount, x + 125, currentY + 10);

  // 5. Garis Putus-Putus (Stub Line)
  currentY += 22;
  doc.setDrawColor(200, 200, 200);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(x + 10, currentY, x + width - 10, currentY);
  doc.setLineDashPattern([], 0); // Reset ke garis biasa

  // 6. Catatan Kaki / Instruksi
  currentY += 8;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(130, 130, 130);
  doc.text('• Tunjukkan e-tiket ini kepada petugas bioskop saat memasuki studio.', x + 10, currentY);
  doc.text('• Selamat menikmati tayangan film Anda!', x + 10, currentY + 5);

  // 7. Generate & Render QR Code (Kanan Bawah)
  try {
    const qrCodeDataUrl = await QRCode.toDataURL(ticket.orderId, {
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 150,
    });

    const qrSize = 22; // Ukuran 22x22 mm
    const qrX = x + width - 10 - qrSize; // Menempel di pojok kanan bawah
    const qrY = currentY - 4;

    doc.addImage(qrCodeDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
  } catch (err) {
    console.error('Gagal memuat QR Code di PDF:', err);
  }

  // Unduh Berkas PDF
  doc.save(`Tiket-${ticket.orderId}.pdf`);
};