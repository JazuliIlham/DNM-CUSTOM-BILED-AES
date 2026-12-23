'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, MessageCircle, Car, Bike, SlidersHorizontal, Wrench } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  short_description: string;
  in_stock: boolean;
  specs?: {
    lens_size_inch?: string;
    low_beam_watt?: string;
    color_temp_kelvin?: string;
  };
  default_variant: {
    id: string;
    sku: string;
    price: number;
    unit_label: string;
    install_fee: number;
    supports_install: boolean;
    effective_stock: number;
  } | null;
  primary_media: {
    url: string;
    caption: string;
  } | null;
}

const CATEGORIES = [
  { id: 'all', label: 'Semua Produk' },
  { id: 'biled', label: 'BiLED AES Projector' },
  { id: 'laser', label: 'Lampu Tembak Laser' },
  { id: 'shroud', label: 'Shroud & Angel Eyes' },
  { id: 'relay', label: 'Kabel Relay Set' },
];

export default function KatalogPage() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');

  const fetchProducts = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (q.trim()) params.set('q', q.trim());
    if (vehicleType) params.set('vehicle_type', vehicleType);
    if (brand.trim()) params.set('brand', brand.trim());
    if (model.trim()) params.set('model', model.trim());

    const res = await fetch(`/api/products?${params.toString()}`);
    const data = await res.json();
    setProducts(data.products || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, vehicleType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts();
  };

  const waLink = `https://wa.me/6285895695273?text=${encodeURIComponent(
    `Halo DNMCUSTOM, saya mencari produk "${q || model || 'BiLED AES'}" dan butuh konsultasi kecocokan.`
  )}`;

  const activeCategoryLabel =
    CATEGORIES.find((c) => c.id === category)?.label || 'Semua Produk';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Breadcrumb ala BullAES */}
      <div className="text-xs text-zinc-500">
        <Link href="/" className="hover:text-zinc-300">
          Beranda
        </Link>{' '}
        / <span className="text-zinc-300">Katalog</span> /{' '}
        <span className="font-semibold text-sky-400">{activeCategoryLabel}</span>
      </div>

      {/* Header & Search */}
      <div className="mt-3 flex flex-col gap-4 border-b border-zinc-800 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">
            {activeCategoryLabel}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Menampilkan {products.length} produk resmi DNMCUSTOM &amp; AES.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 md:w-80">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama produk atau SKU..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400"
          >
            Cari
          </button>
        </form>
      </div>

      {/* Layout Sidebar + Grid ala BullAES */}
      <div className="mt-6 grid gap-6 lg:grid-cols-4">
        {/* Sidebar Filter */}
        <aside className="space-y-5 lg:col-span-1">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" /> Kategori Produk
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5 lg:flex-col">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                    category === cat.id
                      ? 'bg-sky-500 text-zinc-950'
                      : 'bg-zinc-950/60 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">
              Filter Kendaraan
            </h2>
            <div className="mt-3 space-y-2.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setVehicleType(vehicleType === 'motor' ? '' : 'motor')
                  }
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                    vehicleType === 'motor'
                      ? 'border-sky-500 bg-sky-500/15 text-sky-400'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <Bike className="h-3.5 w-3.5" /> Motor
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setVehicleType(vehicleType === 'mobil' ? '' : 'mobil')
                  }
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                    vehicleType === 'mobil'
                      ? 'border-sky-500 bg-sky-500/15 text-sky-400'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <Car className="h-3.5 w-3.5" /> Mobil
                </button>
              </div>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Merek (Honda, Yamaha...)"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
              />
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Model (Vario 160, Brio...)"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
              />
              <button
                type="button"
                onClick={fetchProducts}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        </aside>

        {/* Grid Produk */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
              <p className="text-base font-semibold text-white">
                Produk tidak ditemukan untuk filter/pencarian ini.
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                Konsultasikan tipe kendaraan Anda langsung dengan teknisi kami via
                WhatsApp.
              </p>
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
              >
                <MessageCircle className="h-4 w-4" />
                Konsultasi via WhatsApp
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-sky-500/60 hover:shadow-xl hover:shadow-sky-500/10"
                >
                  <Link
                    href={`/produk/${product.slug}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-800"
                  >
                    {product.primary_media && (
                      <img
                        src={product.primary_media.url}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    )}
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        product.in_stock
                          ? 'bg-emerald-500/90 text-zinc-950'
                          : 'bg-rose-500/90 text-white'
                      }`}
                    >
                      {product.in_stock
                        ? `Stok: ${product.default_variant?.effective_stock ?? 0}`
                        : 'Habis'}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                        {product.category}
                      </span>
                      {product.default_variant?.sku && (
                        <span className="font-mono text-[10px] text-zinc-500">
                          {product.default_variant.sku}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/produk/${product.slug}`}
                      className="mt-1 line-clamp-2 text-sm font-bold text-white group-hover:text-sky-400"
                    >
                      {product.name}
                    </Link>

                    {/* Spec pills ala BullAES */}
                    {product.specs && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {product.specs.lens_size_inch && (
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                            {product.specs.lens_size_inch}
                          </span>
                        )}
                        {product.specs.low_beam_watt && (
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                            {product.specs.low_beam_watt}
                          </span>
                        )}
                        {product.specs.color_temp_kelvin && (
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                            {product.specs.color_temp_kelvin.split(' ')[0]}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-auto pt-4">
                      <p className="text-lg font-extrabold text-white">
                        {product.default_variant
                          ? formatRupiah(product.default_variant.price)
                          : '-'}
                        <span className="ml-1 text-xs font-normal text-zinc-400">
                          / {product.default_variant?.unit_label}
                        </span>
                      </p>
                      {product.default_variant?.supports_install && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-400">
                          <Wrench className="h-3 w-3" /> Paket + Pasang (+
                          {formatRupiah(product.default_variant.install_fee)})
                        </p>
                      )}
                      <Link
                        href={`/produk/${product.slug}`}
                        className="mt-3 block w-full rounded-xl bg-sky-500 py-2 text-center text-xs font-bold text-zinc-950 hover:bg-sky-400"
                      >
                        Lihat Detail &amp; Beli
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
