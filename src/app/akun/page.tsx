'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  User,
  LogOut,
  Package,
  ArrowRight,
  Car,
  ShieldCheck,
  Heart,
  Trash2,
  MapPin,
} from 'lucide-react';
import { formatRupiah, formatWIB } from '@/lib/format';
import type { Order, SavedVehicle } from '@/lib/types';

interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  wa_number: string;
  saved_address: string;
  saved_vehicles: SavedVehicle[];
  wishlist: string[];
}

interface WarrantyItem {
  order_code: string;
  purchase_date: string;
  product_name: string;
  variant_name: string;
  warranty_period: string;
  qc_notes: string | null;
  vehicle: string | null;
}

interface WishlistProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  image_url: string;
}

type AkunTab = 'orders' | 'garage' | 'warranty' | 'wishlist';

export default function AkunPage() {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [warranties, setWarranties] = useState<WarrantyItem[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [tab, setTab] = useState<AkunTab>('orders');

  // Auth form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [waNumber, setWaNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Garage & Address states
  const [addressInput, setAddressInput] = useState('');
  const [vType, setVType] = useState<'motor' | 'mobil'>('motor');
  const [vBrand, setVBrand] = useState('');
  const [vModel, setVModel] = useState('');
  const [vYear, setVYear] = useState('');
  const [vPlate, setVPlate] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    const res = await fetch('/api/customer/me');
    if (res.ok) {
      const data = await res.json();
      setCustomer(data.customer);
      setAddressInput(data.customer?.saved_address || '');
      setOrders(data.orders || []);
      setWarranties(data.warranties || []);
      setWishlistProducts(data.wishlist_products || []);
    } else {
      setCustomer(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const endpoint =
      mode === 'login' ? '/api/customer/login' : '/api/customer/register';
    const payload =
      mode === 'login'
        ? { email, password }
        : { name, email, wa_number: waNumber, password };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error || 'Terjadi kesalahan');
      return;
    }

    await loadProfile();
  };

  const handleLogout = async () => {
    await fetch('/api/customer/logout', { method: 'POST' });
    setCustomer(null);
    setOrders([]);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/customer/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_address', saved_address: addressInput }),
    });
    alert('Alamat utama berhasil disimpan!');
    loadProfile();
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/customer/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_vehicle',
        vehicle_type: vType,
        brand: vBrand,
        model: vModel,
        year: vYear,
        plate_number: vPlate,
      }),
    });
    setVBrand('');
    setVModel('');
    setVYear('');
    setVPlate('');
    loadProfile();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-900" />
      </div>
    );
  }

  if (customer) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/20 text-sky-400">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">{customer.name}</h1>
              <p className="text-xs text-zinc-400">
                {customer.email} · WA: {customer.wa_number}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
          >
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
          <button
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
              tab === 'orders' ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
            }`}
          >
            <Package className="h-3.5 w-3.5" /> Pesanan ({orders.length})
          </button>
          <button
            onClick={() => setTab('garage')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
              tab === 'garage' ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
            }`}
          >
            <Car className="h-3.5 w-3.5" /> Garasi &amp; Alamat
          </button>
          <button
            onClick={() => setTab('warranty')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
              tab === 'warranty' ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Garansi Digital ({warranties.length})
          </button>
          <button
            onClick={() => setTab('wishlist')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
              tab === 'wishlist' ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
            }`}
          >
            <Heart className="h-3.5 w-3.5" /> Wishlist ({wishlistProducts.length})
          </button>
        </div>

        {tab === 'orders' && (
          <div className="mt-6 space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
                Belum ada pesanan.{' '}
                <Link href="/katalog" className="text-sky-400 underline">
                  Belanja sekarang
                </Link>
              </div>
            ) : (
              orders.map((o) => (
                <Link
                  key={o.id}
                  href={`/pesanan/${o.public_token}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 transition hover:border-sky-500/50"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{o.order_code}</p>
                    <p className="text-xs text-zinc-400">
                      {formatWIB(o.created_at)} · {o.fulfillment_type}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-sky-500/15 px-3 py-1 text-[11px] font-bold uppercase text-sky-400">
                      {o.order_status}
                    </span>
                    <span className="text-sm font-extrabold text-white">
                      {formatRupiah(o.total_amount)}
                    </span>
                    <ArrowRight className="h-4 w-4 text-zinc-500" />
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {tab === 'garage' && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {/* Garasi Kendaraan */}
            <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <Car className="h-4 w-4 text-sky-400" /> Garasi Kendaraan Saya
              </h2>
              <form onSubmit={handleAddVehicle} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={vType}
                    onChange={(e) => setVType(e.target.value as 'motor' | 'mobil')}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  >
                    <option value="motor">Motor</option>
                    <option value="mobil">Mobil</option>
                  </select>
                  <input
                    required
                    type="text"
                    placeholder="Merek (Honda...)"
                    value={vBrand}
                    onChange={(e) => setVBrand(e.target.value)}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    type="text"
                    placeholder="Model (Vario 160)"
                    value={vModel}
                    onChange={(e) => setVModel(e.target.value)}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                  <input
                    required
                    type="text"
                    placeholder="Tahun"
                    value={vYear}
                    onChange={(e) => setVYear(e.target.value)}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Plat (Opsional)"
                    value={vPlate}
                    onChange={(e) => setVPlate(e.target.value)}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-sky-500 py-2 text-xs font-bold text-zinc-950"
                >
                  + Simpan Kendaraan
                </button>
              </form>

              <div className="space-y-2 pt-2">
                {(customer.saved_vehicles || []).map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {v.brand} {v.model} ({v.year})
                      </p>
                      <p className="text-zinc-400">
                        {v.vehicle_type.toUpperCase()} {v.plate_number || ''}
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        await fetch('/api/customer/profile', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'remove_vehicle',
                            vehicle_id: v.id,
                          }),
                        });
                        loadProfile();
                      }}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Alamat Pengiriman */}
            <form
              onSubmit={handleSaveAddress}
              className="h-fit space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
            >
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <MapPin className="h-4 w-4 text-emerald-400" /> Alamat Pengiriman Utama
              </h2>
              <textarea
                rows={4}
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Masukkan alamat lengkap untuk mempercepat checkout..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-zinc-950"
              >
                Simpan Alamat
              </button>
            </form>
          </div>
        )}

        {tab === 'warranty' && (
          <div className="mt-6 space-y-3">
            {warranties.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
                Belum ada kartu garansi aktif. Kartu garansi muncul otomatis setelah
                pesanan lunas.
              </div>
            ) : (
              warranties.map((w, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase text-emerald-400">
                      Garansi Aktif · {w.warranty_period}
                    </span>
                    <span className="font-mono text-xs text-zinc-400">
                      {w.order_code}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-white">
                    {w.product_name} ({w.variant_name})
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    Tanggal Beli: {formatWIB(w.purchase_date)}
                    {w.vehicle ? ` · Terpasang di ${w.vehicle}` : ''}
                  </p>
                  {w.qc_notes && (
                    <p className="mt-2 rounded-lg bg-zinc-950/60 p-2.5 text-xs text-emerald-300">
                      Catatan QC Teknisi: {w.qc_notes}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {wishlistProducts.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
                Wishlist masih kosong.
              </div>
            ) : (
              wishlistProducts.map((wp) => (
                <Link
                  key={wp.id}
                  href={`/produk/${wp.slug}`}
                  className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 hover:border-sky-500/50"
                >
                  {wp.image_url && (
                    <img
                      src={wp.image_url}
                      alt={wp.name}
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                  )}
                  <div>
                    <p className="text-sm font-bold text-white">{wp.name}</p>
                    <p className="text-xs font-semibold text-sky-400">
                      {formatRupiah(wp.price)}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
        <div className="flex gap-2 rounded-xl bg-zinc-950 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'login'
                ? 'bg-sky-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'register'
                ? 'bg-sky-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Daftar Akun
          </button>
        </div>

        <h1 className="mt-5 text-xl font-extrabold text-white">
          {mode === 'login' ? 'Masuk ke Akun DNMCUSTOM' : 'Daftar Akun Pelanggan'}
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          {mode === 'login'
            ? 'Pantau riwayat pesanan, garansi digital & garasi kendaraan Anda.'
            : 'Buat akun untuk checkout lebih cepat dan pantau status pesanan.'}
        </p>

        {error && (
          <p className="mt-3 rounded-lg bg-rose-500/15 p-2.5 text-xs text-rose-300">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="text-xs font-medium text-zinc-300">
                  Nama Lengkap *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Budi Santoso"
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-300">
                  Nomor WhatsApp *
                </label>
                <input
                  required
                  type="tel"
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  placeholder="081234567890"
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-medium text-zinc-300">Email *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-300">Password *</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-xl bg-sky-500 py-3 text-sm font-bold text-zinc-950 hover:bg-sky-400 disabled:opacity-50"
          >
            {submitting
              ? 'Memproses...'
              : mode === 'login'
              ? 'Masuk Sekarang'
              : 'Daftar Sekarang'}
          </button>
        </form>
      </div>
    </div>
  );
}
