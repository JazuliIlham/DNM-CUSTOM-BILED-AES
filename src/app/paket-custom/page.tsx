'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bike, Car, Wrench, ShoppingCart, Sparkles } from 'lucide-react';
import { useCart } from '@/components/CartContext';
import { formatRupiah } from '@/lib/format';

interface SimpleProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  default_variant: {
    id: string;
    name: string;
    unit_label: string;
    sku: string;
    price: number;
    install_fee: number;
    supports_install: boolean;
    effective_stock: number;
  } | null;
  primary_media: { url: string } | null;
}

export default function PaketCustomPage() {
  const router = useRouter();
  const { addItem } = useCart();

  const [biledList, setBiledList] = useState<SimpleProduct[]>([]);
  const [shroudList, setShroudList] = useState<SimpleProduct[]>([]);
  const [relayList, setRelayList] = useState<SimpleProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const [vehicleMode, setVehicleMode] = useState<'motor' | 'mobil'>('motor');
  const [selectedBiledId, setSelectedBiledId] = useState('');
  const [selectedShroudId, setSelectedShroudId] = useState('');
  const [includeRelay, setIncludeRelay] = useState(true);
  const [includeInstall, setIncludeInstall] = useState(true);

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d) => {
        const all: SimpleProduct[] = d.products || [];
        const bileds = all.filter((p) => p.category === 'biled' || p.category === 'laser');
        const shrouds = all.filter((p) => p.category === 'shroud');
        const relays = all.filter((p) => p.category === 'relay');
        setBiledList(bileds);
        setShroudList(shrouds);
        setRelayList(relays);
        if (bileds[0]) setSelectedBiledId(bileds[0].id);
        if (shrouds[0]) setSelectedShroudId(shrouds[0].id);
        setLoading(false);
      });
  }, []);

  const qtyMultiplier = vehicleMode === 'mobil' ? 2 : 1;
  const biled = biledList.find((p) => p.id === selectedBiledId);
  const shroud = shroudList.find((p) => p.id === selectedShroudId);
  const relay = relayList[0];

  const biledTotal = biled?.default_variant
    ? (biled.default_variant.price +
        (includeInstall && biled.default_variant.supports_install
          ? biled.default_variant.install_fee
          : 0)) *
      qtyMultiplier
    : 0;

  const shroudTotal =
    shroud?.default_variant ? shroud.default_variant.price * qtyMultiplier : 0;

  const relayTotal =
    includeRelay && relay?.default_variant ? relay.default_variant.price : 0;

  const grandTotal = biledTotal + shroudTotal + relayTotal;

  const handleAddBundle = () => {
    if (biled?.default_variant) {
      addItem({
        product_id: biled.id,
        slug: biled.slug,
        product_name: biled.name,
        variant_id: biled.default_variant.id,
        variant_name: biled.default_variant.name,
        unit_label: biled.default_variant.unit_label,
        sku: biled.default_variant.sku,
        price: biled.default_variant.price,
        install_fee: biled.default_variant.supports_install
          ? biled.default_variant.install_fee
          : 0,
        supports_install: biled.default_variant.supports_install,
        is_install_package: includeInstall && biled.default_variant.supports_install,
        weight_gram: 700,
        max_stock: biled.default_variant.effective_stock,
        quantity: qtyMultiplier,
        image_url: biled.primary_media?.url || '',
      });
    }

    if (shroud?.default_variant) {
      addItem({
        product_id: shroud.id,
        slug: shroud.slug,
        product_name: shroud.name,
        variant_id: shroud.default_variant.id,
        variant_name: shroud.default_variant.name,
        unit_label: shroud.default_variant.unit_label,
        sku: shroud.default_variant.sku,
        price: shroud.default_variant.price,
        install_fee: 0,
        supports_install: false,
        is_install_package: false,
        weight_gram: 200,
        max_stock: shroud.default_variant.effective_stock,
        quantity: qtyMultiplier,
        image_url: shroud.primary_media?.url || '',
      });
    }

    if (includeRelay && relay?.default_variant) {
      addItem({
        product_id: relay.id,
        slug: relay.slug,
        product_name: relay.name,
        variant_id: relay.default_variant.id,
        variant_name: relay.default_variant.name,
        unit_label: relay.default_variant.unit_label,
        sku: relay.default_variant.sku,
        price: relay.default_variant.price,
        install_fee: 0,
        supports_install: false,
        is_install_package: false,
        weight_gram: 250,
        max_stock: relay.default_variant.effective_stock,
        quantity: 1,
        image_url: relay.primary_media?.url || '',
      });
    }

    router.push('/keranjang');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-2xl bg-zinc-900" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="text-xs text-zinc-500">
        <Link href="/" className="hover:text-zinc-300">
          Beranda
        </Link>{' '}
        / <span className="font-semibold text-lime-400">Paket Custom BiLED</span>
      </div>

      <div className="mt-3">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-white sm:text-3xl">
          <Sparkles className="h-6 w-6 text-lime-400" /> Kalkulator Paket Custom BiLED
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Rakit sendiri paket BiLED AES + Shroud + Relay Set + Jasa Pasang sesuai
          kendaraan Anda.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* 1. Pilih Kendaraan */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h2 className="text-sm font-bold text-white">1. Jenis Kendaraan</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVehicleMode('motor')}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-bold ${
                  vehicleMode === 'motor'
                    ? 'border-lime-500 bg-lime-500/10 text-lime-400'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <Bike className="h-4 w-4" /> Motor (1 Lampu / Satuan)
              </button>
              <button
                type="button"
                onClick={() => setVehicleMode('mobil')}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-bold ${
                  vehicleMode === 'mobil'
                    ? 'border-lime-500 bg-lime-500/10 text-lime-400'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <Car className="h-4 w-4" /> Mobil (2 Lampu / Sepasang)
              </button>
            </div>
          </div>

          {/* 2. Pilih BiLED */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h2 className="text-sm font-bold text-white">2. Pilih Proyektor BiLED</h2>
            <div className="mt-3 space-y-2">
              {biledList.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedBiledId(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs ${
                    selectedBiledId === item.id
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-zinc-800 bg-zinc-950'
                  }`}
                >
                  <span className="font-bold text-white">{item.name}</span>
                  <span className="font-semibold text-sky-400">
                    {item.default_variant
                      ? formatRupiah(item.default_variant.price)
                      : '-'}{' '}
                    / unit
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Shroud & Relay */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white">3. Pilih Shroud</h2>
              <select
                value={selectedShroudId}
                onChange={(e) => setSelectedShroudId(e.target.value)}
                className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
              >
                <option value="">Tanpa Shroud</option>
                {shroudList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.default_variant ? formatRupiah(s.default_variant.price) : '-'})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-200">
                <input
                  type="checkbox"
                  checked={includeRelay}
                  onChange={(e) => setIncludeRelay(e.target.checked)}
                  className="h-4 w-4 rounded accent-sky-500"
                />
                Tambah Kabel Relay Set 12V (
                {relay?.default_variant ? formatRupiah(relay.default_variant.price) : '-'})
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-amber-400">
                <input
                  type="checkbox"
                  checked={includeInstall}
                  onChange={(e) => setIncludeInstall(e.target.checked)}
                  className="h-4 w-4 rounded accent-amber-500"
                />
                <Wrench className="h-3.5 w-3.5" /> Sekalian Pasang di Bengkel DNMCUSTOM
              </label>
            </div>
          </div>
        </div>

        {/* Ringkasan Paket */}
        <div className="h-fit rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
          <h2 className="text-base font-bold text-white">Ringkasan Paket Anda</h2>
          <div className="mt-4 space-y-2 border-b border-zinc-800 pb-4 text-xs text-zinc-300">
            <div className="flex justify-between">
              <span>
                {biled?.name} x{qtyMultiplier}
              </span>
              <span className="font-semibold text-white">{formatRupiah(biledTotal)}</span>
            </div>
            {shroud && (
              <div className="flex justify-between">
                <span>
                  {shroud.name} x{qtyMultiplier}
                </span>
                <span className="font-semibold text-white">{formatRupiah(shroudTotal)}</span>
              </div>
            )}
            {includeRelay && relay && (
              <div className="flex justify-between">
                <span>{relay.name} x1</span>
                <span className="font-semibold text-white">{formatRupiah(relayTotal)}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between text-base font-extrabold text-white">
            <span>Estimasi Total</span>
            <span className="text-lime-400">{formatRupiah(grandTotal)}</span>
          </div>

          <button
            type="button"
            onClick={handleAddBundle}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-3.5 text-sm font-bold text-zinc-950 transition hover:scale-[1.02] hover:bg-sky-400"
          >
            <ShoppingCart className="h-4 w-4" /> Masukkan Semua ke Keranjang
          </button>
        </div>
      </div>
    </div>
  );
}
