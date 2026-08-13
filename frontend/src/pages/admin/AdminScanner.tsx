import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface BookingData {
  order_id: string;
  movie_title: string;
  studio: string;
  show_time: string;
  seats: string[];
  total_amount: number;
  status: string;
}

export const AdminScanner: React.FC = () => {
  const [scanResult, setScanResult] = useState<BookingData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [manualOrderId, setManualOrderId] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(true);
  
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  const handleCheckIn = async (orderId: string) => {
    setLoading(true);
    setErrorMessage(null);
    setScanResult(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/api/bookings/check-in/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ order_id: orderId })
      });

      const data = await response.json();

      if (response.ok) {
        setScanResult(data.booking);
      } else {
        setErrorMessage(data.error || 'Tiket tidak valid atau sudah digunakan.');
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('Koneksi server gagal. Pastikan backend server aktif.');
    } finally {
      setLoading(false);
    }
  };

  const stopScanner = useCallback(async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (err) {
        console.error("Gagal menghentikan scanner:", err);
      }
    }
  }, []);

  const startScanner = useCallback(async () => {
    try {
      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode("reader");
      }
      
      if (!html5QrCodeRef.current.isScanning) {
        await html5QrCodeRef.current.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 180, height: 180 },
            aspectRatio: 1.0
          },
          (decodedText) => {
            handleCheckIn(decodedText);
          },
          () => {}
        );
      }
    } catch (err) {
      console.error("Gagal memulai kamera:", err);
    }
  }, []);

  useEffect(() => {
    if (isScanning) {
      startScanner();
    }
    return () => {
      stopScanner();
    };
  }, [isScanning, startScanner, stopScanner]);

  const resetScanner = () => {
    setScanResult(null);
    setErrorMessage(null);
    setManualOrderId('');
    setIsScanning(true);
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0a0a0c',
      color: '#f4f4f5',
      padding: '32px 16px',
      fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      
      {/* STRICT CSS LOCK UNTUK KAMERA HTML5-QRCODE */}
      <style>{`
        #reader {
          width: 260px !important;
          height: 260px !important;
          border: none !important;
          background: #000000 !important;
          border-radius: 16px !important;
          overflow: hidden !important;
          margin: 0 auto !important;
          padding: 0 !important;
        }
        #reader video {
          width: 260px !important;
          height: 260px !important;
          object-fit: cover !important;
          border-radius: 16px !important;
        }
        #reader__scan_region, #reader__scan_region video {
          width: 260px !important;
          height: 260px !important;
        }
        #reader__dashboard, #reader__status_span, #reader__header_message, #reader__scan_region img, #reader img {
          display: none !important;
        }
        @keyframes scan-line {
          0% { top: 0%; opacity: 0.8; }
          50% { top: 95%; opacity: 1; }
          100% { top: 0%; opacity: 0.8; }
        }
        .animate-scanner-line {
          animation: scan-line 2.5s ease-in-out infinite;
        }
      `}</style>

      {/* HEADER UTAMA */}
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 14px',
          borderRadius: '9999px',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid rgba(245, 158, 11, 0.2)',
          color: '#f59e0b',
          fontSize: '12px',
          fontWeight: 600,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          marginBottom: '12px'
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#f59e0b' }}></span>
          Cinema Admin Check-in
        </div>
        <h1 style={{
          fontSize: '28px',
          fontWeight: 900,
          letterSpacing: '0.025em',
          color: '#ffffff',
          margin: '0 0 8px 0',
          textTransform: 'uppercase'
        }}>
          PEMINDAI TIKET DIGITAL
        </h1>
        <p style={{ color: '#a1a1aa', fontSize: '14px', margin: 0, maxWidth: '480px', marginLeft: 'auto', marginRight: 'auto' }}>
          Arahkan QR Code e-tiket pengunjung ke dalam area pemindai di bawah ini.
        </p>
      </div>

      {/* CONTAINER GRID DENGAN STYLES LOCK (2 KOLOM SEJAJAR) */}
      <div style={{
        maxWidth: '920px',
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '24px',
        alignItems: 'start'
      }}>
        
        {/* ================= KARTU KIRI: KAMERA ================= */}
        <div style={{
          backgroundColor: '#131316',
          borderRadius: '20px',
          border: '1px solid #27272a',
          padding: '24px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}>
          
          {/* Header Kartu */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #27272a',
            paddingBottom: '14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>
                <circle cx="12" cy="13" r="3"></circle>
              </svg>
              <span style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.05em', color: '#e4e4e7', textTransform: 'uppercase' }}>
                Kamera Pemindai
              </span>
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              color: '#10b981',
              padding: '4px 10px',
              borderRadius: '9999px',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              fontWeight: 600
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }}></span>
              Aktif
            </span>
          </div>

          {/* Area Kamera Viewfinder */}
          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
            <div style={{
              position: 'relative',
              width: '260px',
              height: '260px',
              borderRadius: '18px',
              backgroundColor: '#000000',
              border: '2px solid rgba(245, 158, 11, 0.4)',
              boxShadow: '0 0 25px rgba(245, 158, 11, 0.15)',
              overflow: 'hidden'
            }}>
              <div id="reader"></div>

              {/* Overlay Frame Sudut Pemindai */}
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ width: '20px', height: '20px', borderLeft: '3px solid #f59e0b', borderTop: '3px solid #f59e0b', borderRadius: '4px 0 0 0' }}></div>
                  <div style={{ width: '20px', height: '20px', borderRight: '3px solid #f59e0b', borderTop: '3px solid #f59e0b', borderRadius: '0 4px 0 0' }}></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ width: '20px', height: '20px', borderLeft: '3px solid #f59e0b', borderBottom: '3px solid #f59e0b', borderRadius: '0 0 0 4px' }}></div>
                  <div style={{ width: '20px', height: '20px', borderRight: '3px solid #f59e0b', borderBottom: '3px solid #f59e0b', borderRadius: '0 0 4px 0' }}></div>
                </div>
              </div>

              {/* Garis Animasi Laser */}
              <div className="animate-scanner-line" style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: '2px',
                background: 'linear-gradient(90deg, transparent 0%, #f59e0b 50%, transparent 100%)',
                boxShadow: '0 0 12px #f59e0b',
                pointerEvents: 'none'
              }}></div>
            </div>
          </div>

          {/* Input Order ID Manual */}
          <div style={{ borderTop: '1px solid #27272a', paddingTop: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#a1a1aa', marginBottom: '8px', fontWeight: 500 }}>
              Atau masukkan Order ID secara manual:
            </label>
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (manualOrderId.trim()) handleCheckIn(manualOrderId.trim());
              }} 
              style={{ display: 'flex', gap: '8px' }}
            >
              <input
                type="text"
                placeholder="Contoh: TRX-8F2B1C"
                value={manualOrderId}
                onChange={(e) => setManualOrderId(e.target.value)}
                style={{
                  flex: 1,
                  backgroundColor: '#09090b',
                  border: '1px solid #27272a',
                  color: '#ffffff',
                  fontSize: '13px',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={!manualOrderId.trim() || loading}
                style={{
                  backgroundColor: '#f59e0b',
                  color: '#000000',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 16px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  opacity: (!manualOrderId.trim() || loading) ? 0.5 : 1,
                  transition: 'background-color 0.2s',
                  whiteSpace: 'nowrap'
                }}
              >
                Cek
              </button>
            </form>
          </div>

        </div>

        {/* ================= KARTU KANAN: STATUS TIKET ================= */}
        <div style={{
          backgroundColor: '#131316',
          borderRadius: '20px',
          border: '1px solid #27272a',
          padding: '24px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: '430px'
        }}>
          
          <div>
            {/* Header Kartu Kanan */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #27272a',
              paddingBottom: '14px',
              marginBottom: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z"></path>
                </svg>
                <span style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.05em', color: '#e4e4e7', textTransform: 'uppercase' }}>
                  Informasi Tiket
                </span>
              </div>
              {scanResult && (
                <span style={{
                  fontSize: '11px',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  color: '#10b981',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  fontWeight: 700,
                  textTransform: 'uppercase'
                }}>
                  Terverifikasi
                </span>
              )}
            </div>

            {/* STATE 1: Loading */}
            {loading && (
              <div style={{ textAlign: 'center', padding: '48px 0' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  border: '3px solid rgba(245, 158, 11, 0.2)',
                  borderTopColor: '#f59e0b',
                  borderRadius: '50%',
                  margin: '0 auto 16px auto',
                  animation: 'spin 1s linear infinite'
                }}></div>
                <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                <p style={{ fontSize: '13px', color: '#a1a1aa', margin: 0 }}>Memverifikasi tiket ke server database...</p>
              </div>
            )}

            {/* STATE 2: Standby / Belum Ada Tiket */}
            {!loading && !scanResult && !errorMessage && (
              <div style={{
                border: '2px dashed #27272a',
                borderRadius: '16px',
                padding: '40px 20px',
                textAlign: 'center',
                backgroundColor: 'rgba(0, 0, 0, 0.2)'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  backgroundColor: '#1f1f23',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px auto',
                  color: '#71717a'
                }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M15 5l0 2"></path><path d="M15 11l0 2"></path><path d="M15 17l0 2"></path>
                    <path d="M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-3a2 2 0 0 0 0 -4v-3a2 2 0 0 1 2 -2"></path>
                  </svg>
                </div>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#e4e4e7', margin: '0 0 6px 0' }}>Siap Memindai Tiket</h4>
                <p style={{ fontSize: '12px', color: '#71717a', margin: 0, maxWidth: '220px', marginLeft: 'auto', marginRight: 'auto' }}>
                  Arahkan QR Code tiket ke area pemindai di sebelah kiri.
                </p>
              </div>
            )}

            {/* STATE 3: Sukses Scan (Tiket Valid) */}
            {!loading && scanResult && (
              <div style={{
                backgroundColor: '#09090b',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #27272a', paddingBottom: '12px' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>ORDER ID</span>
                    <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#f59e0b', margin: '2px 0 0 0' }}>#{scanResult.order_id}</h3>
                  </div>
                  <div style={{ width: '32px', height: '32px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ margin: 'auto' }}>
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                      <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
                      <line x1="7" y1="2" x2="7" y2="22"></line><line x1="17" y1="2" x2="17" y2="22"></line>
                      <line x1="2" y1="12" x2="22" y2="12"></line>
                    </svg>
                    <span style={{ fontWeight: 700, color: '#ffffff' }}>{scanResult.movie_title}</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div style={{ backgroundColor: '#18181b', padding: '10px', borderRadius: '10px', border: '1px solid #27272a' }}>
                      <span style={{ fontSize: '10px', color: '#71717a', display: 'block' }}>STUDIO</span>
                      <strong style={{ fontSize: '12px', color: '#f4f4f5' }}>{scanResult.studio}</strong>
                    </div>
                    <div style={{ backgroundColor: '#18181b', padding: '10px', borderRadius: '10px', border: '1px solid #27272a' }}>
                      <span style={{ fontSize: '10px', color: '#71717a', display: 'block' }}>JAM TAYANG</span>
                      <strong style={{ fontSize: '12px', color: '#f4f4f5' }}>{scanResult.show_time}</strong>
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: '10px 12px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#d4d4d8', fontSize: '12px' }}>Nomor Kursi:</span>
                    <span style={{ color: '#f59e0b', fontWeight: 800, fontSize: '14px', letterSpacing: '0.05em' }}>
                      {scanResult.seats.join(', ')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* STATE 4: Error Verifikasi */}
            {!loading && errorMessage && (
              <div style={{
                backgroundColor: '#09090b',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '32px', height: '32px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ margin: 'auto' }}>
                      <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                  </div>
                  <div>
                    <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#ef4444', margin: 0 }}>Verifikasi Gagal</h4>
                    <p style={{ fontSize: '11px', color: '#a1a1aa', margin: '2px 0 0 0' }}>Tiket tidak dapat digunakan untuk check-in</p>
                  </div>
                </div>
                <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.15)', padding: '10px 12px', borderRadius: '8px', color: '#fca5a5', fontSize: '12px' }}>
                  {errorMessage}
                </div>
              </div>
            )}
          </div>

          {/* Tombol Reset / Scan Selanjutnya */}
          {(scanResult || errorMessage) && (
            <button
              onClick={resetScanner}
              style={{
                marginTop: '16px',
                backgroundColor: '#f59e0b',
                color: '#000000',
                border: 'none',
                borderRadius: '12px',
                padding: '12px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                width: '100%'
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21.5 2v6h-6M2.1 12a9 9 0 0 0 15 6.7l4.4-4remM2.5 22v-6h6M21.9 12a9 9 0 0 0-15-6.7L2.5 9.3"></path>
              </svg>
              Scan Tiket Berikutnya
            </button>
          )}

        </div>

      </div>
    </div>
  );
};