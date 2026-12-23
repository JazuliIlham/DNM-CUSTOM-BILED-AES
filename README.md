# DNMCUSTOM — Web Jual Beli Lampu BiLED AES & Booking Bengkel

Aplikasi web e-commerce sekaligus sistem booking pemasangan bengkel untuk **DNMCUSTOM** (Spesialis Lampu BiLED AES, Laser, Shroud, & Relay Set). Dibangun menggunakan **Next.js (App Router)**, **TypeScript**, dan **Tailwind CSS**.

## Fitur Utama

### Pelanggan & Toko Publik
- **Beranda & Katalog (`/`, `/katalog`)**: Filter kategori (`BiLED`, `Laser`, `Shroud`, `Relay Set`), pencarian nama/SKU, dan filter kecocokan kendaraan.
- **Detail Produk (`/produk/[slug]`)**: Galeri media berlabel (*Unit*, *Low Beam*, *High Beam*, *Terpasang*) + zoom, slider perbandingan *Low vs High Beam*, pilihan varian dengan 1 sumber stok fisik, opsi *Unit Saja* vs *Paket + Pasang*, cek kompatibilitas kendaraan, ulasan pembeli, dan tombol *Wishlist*.
- **Kalkulator Paket Custom (`/paket-custom`)**: Rakit paket BiLED + Shroud + Relay Set + Jasa Pasang sesuai kendaraan (Motor 1 lampu / Mobil 2 lampu) dalam 1 klik.
- **Galeri Hasil Pasang (`/galeri`)**: Dokumentasi sorotan *beam* dan hasil pemasangan dengan filter *Low/High Beam* serta *Motor/Mobil*.
- **Keranjang & Checkout (`/keranjang`, `/checkout`)**: *Idempotency key* anti pesanan ganda, kalkulasi harga di server, reservasi stok & slot bengkel atomik (2 bay, sesi `09:00-12:00` & `13:30-16:30` WIB), serta *auto-fill* dari profil pelanggan.
- **Status Pesanan (`/pesanan/[token]`)**: Pelacakan pesanan via token acak, unggah bukti transfer manual, dan integrasi webhook Midtrans.
- **Akun Pelanggan (`/akun`)**: Register/Login, Riwayat Pesanan, **Garasi Saya** (simpan kendaraan & alamat), **Kartu Garansi Digital**, dan **Wishlist**.
- **Halaman Informasi**: `/tentang`, `/kontak`, `/garansi`, `/retur`, `/panduan`, `/privasi`, serta widget *Floating WhatsApp*.

### Panel Internal (Staf)
- **Login Staf (`/login`)**: Autentikasi cookie `HttpOnly` dengan rate limit.
- **Panel Admin (`/admin`)**: Verifikasi pembayaran, input resi wajib saat `shipped`, ekspor CSV, penanganan *late payment*, penyesuaian stok + audit log, proses refund, kelola slot/hari libur bengkel, manajemen akun staf, dan laporan keuangan.
- **Jadwal Teknisi (`/workshop/bookings`)**: Daftar booking harian dan update status pengerjaan (`scheduled` → `in_progress` → `installed`) beserta catatan QC.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` (atau port yang tersedia) di browser.

## Konfigurasi Produksi

1. Salin `.env.example` menjadi `.env` dan isi variabel lingkungan (`DATABASE_URL`, `MIDTRANS_SERVER_KEY`, `CRON_SECRET`, `WHATSAPP_ADMIN_NUMBER`, dll).
2. Jalankan skema database PostgreSQL yang tersedia di `supabase/schema.sql`.
3. Deploy ke Vercel Pro atau VPS, lalu jadwalkan cron job ke `/api/cron/expire-orders`.
