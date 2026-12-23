import Link from 'next/link';
import { ShieldCheck, Wrench, Zap, Award, MapPin, Clock, MessageCircle } from 'lucide-react';

export default function TentangPage() {
  const waNumber = process.env.WHATSAPP_ADMIN_NUMBER || '6285895695273';
  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    'Halo DNMCUSTOM, saya ingin bertanya tentang produk dan jadwal pemasangan di bengkel.'
  )}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Breadcrumb */}
      <div className="text-xs text-zinc-500">
        <Link href="/" className="hover:text-zinc-300">
          Beranda
        </Link>{' '}
        / <span className="font-semibold text-sky-400">Tentang Kami</span>
      </div>

      {/* Hero About */}
      <section className="mt-4 rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 p-8 md:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-400">
          <Zap className="h-3.5 w-3.5" /> Tentang DNMCUSTOM
        </span>
        <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Spesialis Pencahayaan Otomotif &amp; Bengkel Retrofit BiLED AES
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-300 sm:text-base">
          DNMCUSTOM hadir untuk menjawab kebutuhan pengendara motor dan mobil di
          Indonesia akan pencahayaan malam yang terang, fokus, namun tetap aman dan
          tidak menyilaukan pengendara lain. Kami menyediakan unit proyektor BiLED AES,
          lampu tembak laser, shroud, dan kabel relay set berkualitas, sekaligus
          layanan pemasangan profesional langsung di bengkel kami.
        </p>
      </section>

      {/* Nilai & Keunggulan */}
      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-sky-500/50">
          <Award className="h-6 w-6 text-sky-400" />
          <h2 className="mt-3 text-sm font-bold text-white">Produk Terkurasi</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Hanya menjual unit BiLED AES, laser, shroud, dan relay set dengan
            spesifikasi teruji dan foto sorotan beam asli.
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-sky-500/50">
          <Wrench className="h-6 w-6 text-amber-400" />
          <h2 className="mt-3 text-sm font-bold text-white">Pemasangan Rapi</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Dikerjakan teknisi berpengalaman dengan standar kelistrikan aman (relay +
            sekring) dan penyetelan cut-off RHD presisi.
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-sky-500/50">
          <ShieldCheck className="h-6 w-6 text-emerald-400" />
          <h2 className="mt-3 text-sm font-bold text-white">Garansi Jelas</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Setiap pembelian dilengkapi kartu garansi resmi dan catatan QC teknisi
            yang tersimpan di sistem pesanan Anda.
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-sky-500/50">
          <Clock className="h-6 w-6 text-sky-400" />
          <h2 className="mt-3 text-sm font-bold text-white">Booking Terjadwal</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Sistem 2 bay bengkel dengan 2 sesi harian (09:00–12:00 &amp; 13:30–16:30
            WIB) sehingga Anda tidak perlu antre berjam-jam.
          </p>
        </div>
      </section>

      {/* Info Bengkel & CTA */}
      <section className="mt-10 grid gap-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 md:grid-cols-2 md:items-center">
        <div>
          <h2 className="text-xl font-bold text-white">Kunjungi Bengkel Kami</h2>
          <div className="mt-4 space-y-2 text-sm text-zinc-300">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <span>Workshop DNMCUSTOM — Spesialis Lampu BiLED AES (Motor &amp; Mobil)</span>
            </p>
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Senin – Sabtu | Sesi 1: 09:00–12:00 WIB · Sesi 2: 13:30–16:30 WIB
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 md:justify-end">
          <Link
            href="/katalog"
            className="rounded-xl bg-sky-500 px-5 py-3 text-xs font-bold text-zinc-950 transition duration-200 hover:scale-105 hover:bg-sky-400"
          >
            Lihat Katalog Produk
          </Link>
        </div>
      </section>
    </div>
  );
}
