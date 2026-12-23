import Link from 'next/link';
import {
  ShoppingBag,
  CalendarCheck,
  MessageCircle,
  ShieldCheck,
  Zap,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { readDb, getEffectiveStock, formatRupiah } from '@/lib/store';

export default function HomePage() {
  const db = readDb();
  const activeProducts = db.products.filter((p) => p.is_active).slice(0, 4);
  const waNumber = process.env.WHATSAPP_ADMIN_NUMBER || '6285895695273';
  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    'Halo DNMCUSTOM, saya ingin konsultasi kecocokan lampu BiLED AES untuk kendaraan saya.'
  )}`;

  return (
    <div>
      {/* FR-01: Hero dengan tombol belanja dan booking terlihat di layar ponsel tanpa banyak scroll */}
      <section className="relative overflow-hidden border-b border-zinc-900 bg-black px-4 py-10 md:py-16">
        {/* Efek grid & sorotan cahaya BiLED */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:40px_40px] opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-lime-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-lime-500/30 bg-lime-500/10 px-3 py-1 text-xs font-medium text-lime-400">
            <Zap className="h-3.5 w-3.5" />
            Spesialis BiLED AES &amp; Bengkel Pasang Resmi
          </div>

          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Terang Maksimal, Cut-Off Rapi,{' '}
            <span className="text-sky-400">Terima Beres di Bengkel.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Beli unit BiLED AES, Laser, Shroud, &amp; Relay Set resmi. Cek
            kecocokan kendaraan, lihat foto beam asli, atau langsung booking slot
            pemasangan di bengkel kami.
          </p>

          {/* 3 Tombol Utama (FR-01) */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-sky-500/20 transition duration-200 hover:scale-105 hover:bg-sky-400 active:scale-95"
            >
              <ShoppingBag className="h-4 w-4" />
              Belanja Produk
            </Link>
            <Link
              href="/katalog?paket=pasang"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition duration-200 hover:scale-105 hover:bg-amber-400 active:scale-95"
            >
              <CalendarCheck className="h-4 w-4" />
              Booking Pasang
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 text-xs text-zinc-400 sm:grid-cols-4">
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Cut-off RHD Anti Silau</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Garansi Jelas &amp; Terdata</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3">
              <CalendarCheck className="h-4 w-4 shrink-0 text-amber-400" />
              <span>2 Bay Bengkel Terjadwal</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3">
              <Zap className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Checkout Cepat &amp; Aman</span>
            </div>
          </div>
        </div>
      </section>

      {/* Produk Unggulan */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Produk Populer
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Stok real-time &amp; opsi paket pasang tersedia
            </p>
          </div>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1 text-sm font-semibold text-sky-400 hover:text-sky-300"
          >
            Lihat Semua <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activeProducts.map((product) => {
            const defVar =
              db.variants.find(
                (v) => v.product_id === product.id && v.is_default && v.is_active
              ) || db.variants.find((v) => v.product_id === product.id);
            const media = db.media.find((m) => m.product_id === product.id);
            const stock = defVar ? getEffectiveStock(db.variants, defVar.id) : 0;

            return (
              <Link
                key={product.id}
                href={`/produk/${product.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-sky-500/50 hover:shadow-xl hover:shadow-sky-500/10"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-800">
                  {media ? (
                    <img
                      src={media.url}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : null}
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      stock > 0
                        ? 'bg-emerald-500/90 text-zinc-950'
                        : 'bg-rose-500/90 text-white'
                    }`}
                  >
                    {stock > 0 ? `Stok: ${stock}` : 'Habis'}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    {product.category}
                  </span>
                  <h3 className="mt-1 line-clamp-2 text-sm font-bold text-white group-hover:text-sky-400">
                    {product.name}
                  </h3>
                  <div className="mt-auto pt-3">
                    <p className="text-base font-extrabold text-white">
                      {defVar ? formatRupiah(defVar.price) : '-'}
                      <span className="ml-1.5 text-xs font-normal text-zinc-400">
                        / {defVar?.unit_label}
                      </span>
                    </p>
                    {defVar?.supports_install && (
                      <p className="mt-0.5 text-[11px] text-amber-400">
                        + Jasa pasang {formatRupiah(defVar.install_fee)}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
