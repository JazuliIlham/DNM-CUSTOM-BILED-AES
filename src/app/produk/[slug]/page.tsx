'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  ShoppingCart,
  Wrench,
  ZoomIn,
  X,
  Package,
  Zap,
  Heart,
} from 'lucide-react';
import { useCart } from '@/components/CartContext';
import { BeamComparisonSlider } from '@/components/BeamComparisonSlider';
import { ProductReviews } from '@/components/ProductReviews';
import { formatRupiah } from '@/lib/format';
import type { Product, ProductMedia, ProductVariant } from '@/lib/types';

interface EnrichedVariant extends ProductVariant {
  effective_stock: number;
}

interface CrossSellItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  unit_label: string;
  image_url: string;
}

const MEDIA_LABELS: Record<string, string> = {
  product: 'Unit',
  low_beam: 'Low Beam',
  high_beam: 'High Beam',
  installed: 'Terpasang',
  video: 'Video',
};

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [variants, setVariants] = useState<EnrichedVariant[]>([]);
  const [media, setMedia] = useState<ProductMedia[]>([]);
  const [crossSell, setCrossSell] = useState<CrossSellItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [isInstallPackage, setIsInstallPackage] = useState(false);
  const [qty, setQty] = useState(1);

  // Cek kompatibilitas (FR-14)
  const [compType, setCompType] = useState<'motor' | 'mobil'>('motor');
  const [compBrand, setCompBrand] = useState('');
  const [compModel, setCompModel] = useState('');
  const [compYear, setCompYear] = useState('');
  const [compResult, setCompResult] = useState<{
    level: 'plug_and_play' | 'need_bracket' | 'consult';
    message: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch(`/api/products/${params.slug}`);
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const data = await res.json();
      setProduct(data.product);
      setVariants(data.variants || []);
      setMedia(data.media || []);
      setCrossSell(data.cross_sell || []);

      const def =
        (data.variants || []).find(
          (v: EnrichedVariant) => v.is_default && v.effective_stock > 0
        ) ||
        (data.variants || []).find((v: EnrichedVariant) => v.effective_stock > 0) ||
        data.variants?.[0];
      if (def) setSelectedVariantId(def.id);
      setLoading(false);
    }
    load();
  }, [params.slug]);

  const selectedVariant = variants.find((v) => v.id === selectedVariantId) || null;
  const currentMedia = media[selectedMediaIdx] || null;

  const finalUnitPrice = selectedVariant
    ? selectedVariant.price +
      (isInstallPackage && selectedVariant.supports_install
        ? selectedVariant.install_fee
        : 0)
    : 0;

  const handleCheckCompatibility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const qs = new URLSearchParams({
      product_id: product.id,
      vehicle_type: compType,
    });
    if (compBrand.trim()) qs.set('brand', compBrand.trim());
    if (compModel.trim()) qs.set('model', compModel.trim());
    if (compYear.trim()) qs.set('year', compYear.trim());

    const res = await fetch(`/api/compatibility?${qs.toString()}`);
    const data = await res.json();
    if (data.found && data.matches?.length > 0) {
      setCompResult({
        level: data.level,
        message: data.matches[0].notes || 'Cocok untuk kendaraan Anda.',
      });
    } else {
      setCompResult({
        level: 'consult',
        message:
          data.message ||
          'Data tidak ditemukan. Konsultasikan ke teknisi via WhatsApp.',
      });
    }
  };

  const handleAddToCart = (goCheckout = false) => {
    if (!product || !selectedVariant || selectedVariant.effective_stock <= 0) return;
    addItem({
      product_id: product.id,
      slug: product.slug,
      product_name: product.name,
      variant_id: selectedVariant.id,
      variant_name: selectedVariant.name,
      unit_label: selectedVariant.unit_label,
      sku: selectedVariant.sku,
      price: selectedVariant.price,
      install_fee: selectedVariant.supports_install ? selectedVariant.install_fee : 0,
      supports_install: selectedVariant.supports_install,
      is_install_package: isInstallPackage && selectedVariant.supports_install,
      weight_gram: selectedVariant.weight_gram,
      max_stock: selectedVariant.effective_stock,
      quantity: qty,
      image_url: media[0]?.url || '',
    });
    if (goCheckout) {
      router.push('/checkout');
    } else {
      router.push('/keranjang');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-900" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-white">Produk tidak ditemukan</h1>
        <Link href="/katalog" className="mt-4 inline-block text-sky-400 underline">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const waText = `Halo DNMCUSTOM, saya tertarik dengan ${product.name}${
    selectedVariant ? ` (${selectedVariant.name})` : ''
  }. Apakah cocok untuk kendaraan saya?`;
  const waLink = `https://wa.me/6285895695273?text=${encodeURIComponent(waText)}`;

  const specRows: Array<[string, string | number | undefined]> = [
    ['Ukuran Lensa', product.specs.lens_size_inch],
    ['Jenis Lensa', product.specs.lens_type],
    ['Tipe Cut-off', product.specs.cutoff_type],
    ['Suhu Warna (Kelvin)', product.specs.color_temp_kelvin],
    ['Tegangan', product.specs.voltage],
    ['Daya Low Beam', product.specs.low_beam_watt],
    ['Daya High Beam', product.specs.high_beam_watt],
    ['Tipe Driver', product.specs.driver_type],
    ['Pendingin', product.specs.cooling],
    ['Rating Tahan Air', product.specs.waterproof_rating],
    ['Dimensi', product.specs.dimensions],
    ['Berat', product.specs.weight_gram ? `${product.specs.weight_gram} gram` : undefined],
    ['Masa Garansi', product.specs.warranty_period],
  ].filter(([, val]) => val !== undefined && val !== '') as Array<[string, string | number]>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 md:pb-12">
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Galeri Media Berlabel (FR-10) */}
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
            {currentMedia ? (
              <img
                src={currentMedia.url}
                alt={currentMedia.caption}
                className="h-full w-full object-cover"
              />
            ) : null}
            {currentMedia && (
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl bg-zinc-950/80 px-3 py-2 backdrop-blur">
                <div>
                  <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-400">
                    {MEDIA_LABELS[currentMedia.type] || currentMedia.type}
                  </span>
                  <p className="mt-0.5 text-xs text-zinc-200">{currentMedia.caption}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="rounded-lg bg-zinc-800 p-2 text-zinc-200 hover:bg-zinc-700"
                  aria-label="Perbesar foto"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {media.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMediaIdx(idx)}
                className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  idx === selectedMediaIdx ? 'border-sky-500' : 'border-zinc-800 opacity-70'
                }`}
              >
                <img src={m.url} alt={m.caption} className="h-full w-full object-cover" />
                <span className="absolute bottom-0 left-0 right-0 bg-zinc-950/80 py-0.5 text-center text-[9px] font-semibold text-white">
                  {MEDIA_LABELS[m.type] || m.type}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Info Produk & Varian */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
            {product.category}
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">{product.short_description}</p>

          {/* Harga & Label Satuan/Sepasang (FR-12) */}
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {selectedVariant ? formatRupiah(finalUnitPrice) : '-'}
            </span>
            {selectedVariant && (
              <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-sky-400">
                {selectedVariant.unit_label}
              </span>
            )}
          </div>

          {/* Pilihan Varian (FR-11) */}
          <div className="mt-5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Pilih Varian
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {variants.map((v) => {
                const outOfStock = v.effective_stock <= 0;
                const active = v.id === selectedVariantId;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      if (!v.supports_install) setIsInstallPackage(false);
                      setQty(1);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      outOfStock
                        ? 'cursor-not-allowed border-zinc-800 bg-zinc-900/40 opacity-50'
                        : active
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{v.name}</span>
                      <span className="text-[11px] text-zinc-400">
                        {outOfStock ? 'Habis' : `Stok ${v.effective_stock}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-sky-400">
                      {formatRupiah(v.price)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Opsi Unit Saja vs Paket + Pasang (FR-13) */}
          {selectedVariant?.supports_install && (
            <div className="mt-5">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Opsi Pemasangan
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsInstallPackage(false)}
                  className={`rounded-xl border p-3 text-left ${
                    !isInstallPackage
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-zinc-800 bg-zinc-900'
                  }`}
                >
                  <p className="text-sm font-bold text-white">Unit Saja</p>
                  <p className="text-xs text-zinc-400">Kirim / Ambil di toko</p>
                </button>
                <button
                  type="button"
                  onClick={() => setIsInstallPackage(true)}
                  className={`rounded-xl border p-3 text-left ${
                    isInstallPackage
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-zinc-800 bg-zinc-900'
                  }`}
                >
                  <p className="flex items-center gap-1 text-sm font-bold text-amber-400">
                    <Wrench className="h-3.5 w-3.5" /> Paket + Pasang
                  </p>
                  <p className="text-xs text-zinc-300">
                    + {formatRupiah(selectedVariant.install_fee)} / unit
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Jumlah & Tombol Aksi */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-2.5 text-sm font-bold text-white"
              >
                -
              </button>
              <span className="px-3 text-sm font-semibold text-white">{qty}</span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) =>
                    Math.min(selectedVariant?.effective_stock || 1, q + 1)
                  )
                }
                className="px-3 py-2.5 text-sm font-bold text-white"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!selectedVariant || selectedVariant.effective_stock <= 0}
              onClick={() => handleAddToCart(false)}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-sky-400 disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              Tambah ke Keranjang
            </button>

            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-400 hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-4 w-4" />
              Tanya WA
            </a>

            <button
              type="button"
              onClick={async () => {
                const res = await fetch('/api/customer/profile', {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: 'toggle_wishlist',
                    product_id: product.id,
                  }),
                });
                if (res.status === 401) {
                  router.push('/akun');
                  return;
                }
                if (res.ok) {
                  alert('Wishlist diperbarui! Cek di halaman Akun Saya.');
                }
              }}
              aria-label="Simpan ke Wishlist"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-zinc-300 hover:border-rose-500/50 hover:text-rose-400"
            >
              <Heart className="h-4 w-4" />
            </button>
          </div>

          {/* Isi Box & Catatan Kelistrikan (FR-16) */}
          <div className="mt-6 space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
                <Package className="h-4 w-4 text-sky-400" /> Isi Dalam Box
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-zinc-300">
                {product.box_contents.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="border-t border-zinc-800 pt-3">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Zap className="h-4 w-4" /> Catatan Kelistrikan &amp; Pemasangan
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                {product.electrical_notes}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Simulasi Perbandingan Beam (Low vs High) */}
      {media.some((m) => m.type === 'low_beam') &&
        media.some((m) => m.type === 'high_beam') && (
          <BeamComparisonSlider
            lowBeamUrl={media.find((m) => m.type === 'low_beam')!.url}
            highBeamUrl={media.find((m) => m.type === 'high_beam')!.url}
          />
        )}

      {/* Cek Kompatibilitas Kendaraan (FR-14) */}
      <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <h2 className="text-base font-bold text-white">
          Cek Kompatibilitas Kendaraan
        </h2>
        <form
          onSubmit={handleCheckCompatibility}
          className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5"
        >
          <select
            value={compType}
            onChange={(e) => setCompType(e.target.value as 'motor' | 'mobil')}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          >
            <option value="motor">Motor</option>
            <option value="mobil">Mobil</option>
          </select>
          <input
            type="text"
            placeholder="Merek (mis. Honda)"
            value={compBrand}
            onChange={(e) => setCompBrand(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Model (mis. Vario 160)"
            value={compModel}
            onChange={(e) => setCompModel(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          />
          <input
            type="number"
            placeholder="Tahun (mis. 2023)"
            value={compYear}
            onChange={(e) => setCompYear(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-zinc-950 hover:bg-sky-400"
          >
            Cek Kecocokan
          </button>
        </form>

        {compResult && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs ${
              compResult.level === 'plug_and_play'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : compResult.level === 'need_bracket'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-zinc-700 bg-zinc-800/70 text-zinc-300'
            }`}
          >
            {compResult.level === 'plug_and_play' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div>
              <span className="font-bold uppercase">
                {compResult.level === 'plug_and_play'
                  ? 'Plug & Play'
                  : compResult.level === 'need_bracket'
                  ? 'Perlu Coak / Bracket'
                  : 'Konsultasi Teknisi'}
              </span>
              <p className="mt-0.5">{compResult.message}</p>
            </div>
          </div>
        )}
      </section>

      {/* Tabel Spesifikasi (FR-15 & Kontrak 6.2.1) */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-white">Spesifikasi Lengkap</h2>
        <div className="mt-3 overflow-hidden rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-xs sm:text-sm">
            <tbody className="divide-y divide-zinc-800">
              {specRows.map(([label, val]) => (
                <tr key={label} className="bg-zinc-900/40">
                  <th className="w-2/5 px-4 py-3 font-medium text-zinc-400">
                    {label}
                  </th>
                  <td className="px-4 py-3 font-semibold text-white">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ulasan & Rating Pembeli */}
      <ProductReviews productId={product.id} />

      {/* Cross-sell Maksimal 3 Produk (FR-19) */}
      {crossSell.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-white">Produk Pendamping</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {crossSell.map((cs) => (
              <Link
                key={cs.id}
                href={`/produk/${cs.slug}`}
                className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 hover:border-sky-500/50"
              >
                {cs.image_url && (
                  <img
                    src={cs.image_url}
                    alt={cs.name}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                )}
                <div>
                  <p className="text-xs font-bold text-white">{cs.name}</p>
                  <p className="mt-0.5 text-xs font-semibold text-sky-400">
                    {formatRupiah(cs.price)} / {cs.unit_label}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Buy Bar (FR-18) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between border-t border-zinc-800 bg-zinc-950/95 px-4 py-3 backdrop-blur md:hidden">
        <div>
          <p className="text-[11px] text-zinc-400">Total Harga</p>
          <p className="text-base font-extrabold text-white">
            {formatRupiah(finalUnitPrice * qty)}
          </p>
        </div>
        <button
          type="button"
          disabled={!selectedVariant || selectedVariant.effective_stock <= 0}
          onClick={() => handleAddToCart(true)}
          className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-zinc-950 disabled:opacity-50"
        >
          Beli Sekarang
        </button>
      </div>

      {/* Modal Zoom Foto */}
      {zoomOpen && currentMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 rounded-full bg-zinc-800 p-2 text-white"
            onClick={() => setZoomOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={currentMedia.url}
            alt={currentMedia.caption}
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
