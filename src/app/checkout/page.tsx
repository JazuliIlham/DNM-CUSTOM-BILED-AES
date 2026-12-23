'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, Calendar, Truck, Store, Wrench } from 'lucide-react';
import { useCart } from '@/components/CartContext';
import { formatRupiah } from '@/lib/format';
import type { FulfillmentType, PaymentMethod, WorkshopSession } from '@/lib/types';

interface CourierQuote {
  code: string;
  name: string;
  eta: string;
  cost: number;
}

interface SlotSession {
  session: WorkshopSession;
  capacity: number;
  booked: number;
  remaining: number;
  is_closed: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, clearCart } = useCart();

  const hasInstallItem = items.some((i) => i.is_install_package);
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    hasInstallItem ? 'workshop' : 'delivery'
  );
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('manual_transfer');

  const [customerName, setCustomerName] = useState('');
  const [customerWa, setCustomerWa] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCourier, setShippingCourier] = useState('jne_reg');
  const [quotes, setQuotes] = useState<CourierQuote[]>([]);

  // Booking bengkel
  const [todayStr, setTodayStr] = useState('2026-12-23');
  const [bookingDate, setBookingDate] = useState('2026-12-23');

  useEffect(() => {
    const t = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setTodayStr(t);
    setBookingDate(t);
    fetch('/api/customer/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.customer) {
          setCustomerName((prev) => prev || d.customer.name);
          setCustomerWa((prev) => prev || d.customer.wa_number);
          setCustomerEmail((prev) => prev || d.customer.email);
          if (d.customer.saved_address) {
            setShippingAddress((prev) => prev || d.customer.saved_address);
          }
          if (Array.isArray(d.customer.saved_vehicles)) {
            setSavedVehicles(d.customer.saved_vehicles);
          }
        }
      })
      .catch(() => {});
  }, []);
  const [slotSessions, setSlotSessions] = useState<SlotSession[]>([]);
  const [isPastDate, setIsPastDate] = useState(false);
  const [bookingSession, setBookingSession] =
    useState<WorkshopSession>('09:00-12:00');
  const [vehicleType, setVehicleType] = useState<'motor' | 'mobil'>('motor');
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [plateNumber, setPlateNumber] = useState('');

  const [idempotencyKey, setIdempotencyKey] = useState('');

  useEffect(() => {
    setIdempotencyKey(
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
    );
  }, []);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedVehicles, setSavedVehicles] = useState<
    Array<{
      id: string;
      vehicle_type: 'motor' | 'mobil';
      brand: string;
      model: string;
      year: string;
      plate_number?: string;
    }>
  >([]);

  const totalWeightGram = items.reduce(
    (s, i) => s + i.weight_gram * i.quantity,
    0
  );
  const subtotalItems = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const totalInstallFee =
    fulfillmentType === 'workshop'
      ? items.reduce(
          (s, i) => s + (i.is_install_package ? i.install_fee : 0) * i.quantity,
          0
        )
      : 0;

  const selectedQuote = quotes.find((q) => q.code === shippingCourier);
  const shippingCost =
    fulfillmentType === 'delivery' ? selectedQuote?.cost ?? 0 : 0;
  const totalAmount = subtotalItems + totalInstallFee + shippingCost;

  useEffect(() => {
    if (hasInstallItem) {
      setFulfillmentType('workshop');
    }
  }, [hasInstallItem]);

  useEffect(() => {
    if (fulfillmentType !== 'delivery' || items.length === 0) return;
    fetch('/api/shipping/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ total_weight_gram: totalWeightGram }),
    })
      .then((r) => r.json())
      .then((d) => setQuotes(d.quotes || []))
      .catch(() => {});
  }, [fulfillmentType, totalWeightGram, items.length]);

  useEffect(() => {
    if (fulfillmentType !== 'workshop' || !bookingDate) return;
    fetch(`/api/workshop/slots?date=${bookingDate}`)
      .then((r) => r.json())
      .then((d) => {
        setIsPastDate(Boolean(d.is_past));
        setSlotSessions(d.sessions || []);
      })
      .catch(() => {});
  }, [fulfillmentType, bookingDate]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-base font-semibold text-white">
          Keranjang kosong. Tambahkan produk sebelum checkout.
        </p>
        <Link href="/katalog" className="mt-4 inline-block text-sky-400 underline">
          Ke Katalog
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const payload = {
        idempotency_key: idempotencyKey,
        customer_name: customerName,
        customer_wa: customerWa,
        customer_email: customerEmail || undefined,
        fulfillment_type: fulfillmentType,
        payment_method: paymentMethod,
        shipping_address:
          fulfillmentType === 'delivery' ? shippingAddress : undefined,
        shipping_courier:
          fulfillmentType === 'delivery' ? shippingCourier : undefined,
        items: items.map((i) => ({
          variant_id: i.variant_id,
          quantity: i.quantity,
          is_install_package: i.is_install_package,
        })),
        booking:
          fulfillmentType === 'workshop'
            ? {
                booking_date: bookingDate,
                session: bookingSession,
                vehicle_type: vehicleType,
                vehicle_brand: vehicleBrand,
                vehicle_model: vehicleModel,
                vehicle_year: vehicleYear,
                plate_number: plateNumber || undefined,
              }
            : null,
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal membuat pesanan');
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(`/pesanan/${data.order.public_token}`);
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan. Silakan coba lagi.');
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-white">Checkout Pesanan</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Pesan tanpa perlu buat akun. Stok &amp; slot bengkel dikunci otomatis saat
        pesanan dibuat.
      </p>

      {errorMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Data Pembeli (FR-21) */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <h2 className="text-base font-bold text-white">1. Data Pembeli</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-zinc-300">
                  Nama Lengkap *
                </label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-zinc-300">
                    Nomor WhatsApp *
                  </label>
                  <input
                    required
                    type="tel"
                    value={customerWa}
                    onChange={(e) => setCustomerWa(e.target.value)}
                    placeholder="081234567890"
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">
                    Email (Opsional)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="budi@email.com"
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Metode Pemenuhan */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <h2 className="text-base font-bold text-white">
              2. Metode Pengambilan / Pemasangan
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                disabled={hasInstallItem}
                onClick={() => setFulfillmentType('delivery')}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold ${
                  fulfillmentType === 'delivery'
                    ? 'border-sky-500 bg-sky-500/10 text-sky-400'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 disabled:opacity-40'
                }`}
              >
                <Truck className="h-4 w-4" /> Kirim Ekspedisi
              </button>
              <button
                type="button"
                disabled={hasInstallItem}
                onClick={() => setFulfillmentType('pickup')}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold ${
                  fulfillmentType === 'pickup'
                    ? 'border-sky-500 bg-sky-500/10 text-sky-400'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 disabled:opacity-40'
                }`}
              >
                <Store className="h-4 w-4" /> Ambil di Toko
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentType('workshop')}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold ${
                  fulfillmentType === 'workshop'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <Wrench className="h-4 w-4" /> Pasang di Bengkel
              </button>
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-medium text-zinc-300">
                    Alamat Pengiriman Lengkap *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Jalan, RT/RW, Kecamatan, Kota, Kode Pos"
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">
                    Pilih Kurir *
                  </label>
                  <div className="mt-1 grid gap-2 sm:grid-cols-2">
                    {quotes.map((q) => (
                      <button
                        key={q.code}
                        type="button"
                        onClick={() => setShippingCourier(q.code)}
                        className={`rounded-xl border p-3 text-left text-xs ${
                          shippingCourier === q.code
                            ? 'border-sky-500 bg-sky-500/10'
                            : 'border-zinc-800 bg-zinc-950'
                        }`}
                      >
                        <p className="font-bold text-white">{q.name}</p>
                        <p className="text-zinc-400">
                          {formatRupiah(q.cost)} ({q.eta})
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {fulfillmentType === 'workshop' && (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                    <Calendar className="h-3.5 w-3.5 text-amber-400" /> Tanggal
                    Pemasangan (WIB) *
                  </label>
                  <input
                    required
                    type="date"
                    min={todayStr}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                  />
                  {isPastDate && (
                    <p className="mt-1 text-xs text-rose-400">
                      Tanggal lampau tidak tersedia.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-300">
                    Pilih Sesi Bengkel (2 Bay per Sesi) *
                  </label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    {slotSessions.map((s) => {
                      const disabled = s.is_closed || s.remaining <= 0;
                      return (
                        <button
                          key={s.session}
                          type="button"
                          disabled={disabled}
                          onClick={() => setBookingSession(s.session)}
                          className={`rounded-xl border p-3 text-left text-xs ${
                            disabled
                              ? 'cursor-not-allowed border-zinc-800 bg-zinc-950 opacity-40'
                              : bookingSession === s.session
                              ? 'border-amber-500 bg-amber-500/10'
                              : 'border-zinc-800 bg-zinc-950'
                          }`}
                        >
                          <p className="font-bold text-white">{s.session} WIB</p>
                          <p className="text-zinc-400">
                            {s.is_closed
                              ? 'Tutup'
                              : `Sisa ${s.remaining} dari ${s.capacity} bay`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {savedVehicles.length > 0 && (
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-sky-400">
                        Pilih dari Garasi Saya (Opsional)
                      </label>
                      <select
                        onChange={(e) => {
                          const v = savedVehicles.find((sv) => sv.id === e.target.value);
                          if (v) {
                            setVehicleType(v.vehicle_type);
                            setVehicleBrand(v.brand);
                            setVehicleModel(v.model);
                            setVehicleYear(v.year);
                            setPlateNumber(v.plate_number || '');
                          }
                        }}
                        className="mt-1 w-full rounded-xl border border-sky-500/40 bg-zinc-950 px-3 py-2 text-xs text-white"
                      >
                        <option value="">-- Isi otomatis dari Garasi --</option>
                        {savedVehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.brand} {v.model} ({v.year}) {v.plate_number || ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-medium text-zinc-300">
                      Jenis Kendaraan *
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) =>
                        setVehicleType(e.target.value as 'motor' | 'mobil')
                      }
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                    >
                      <option value="motor">Motor</option>
                      <option value="mobil">Mobil</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-300">
                      Merek *
                    </label>
                    <input
                      required
                      type="text"
                      value={vehicleBrand}
                      onChange={(e) => setVehicleBrand(e.target.value)}
                      placeholder="Honda / Yamaha / Toyota"
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-300">
                      Model *
                    </label>
                    <input
                      required
                      type="text"
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      placeholder="Vario 160 / NMAX / Brio"
                      className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-300">
                      Tahun &amp; Plat (Opsional) *
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        required
                        type="text"
                        value={vehicleYear}
                        onChange={(e) => setVehicleYear(e.target.value)}
                        placeholder="2023"
                        className="w-24 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                      />
                      <input
                        type="text"
                        value={plateNumber}
                        onChange={(e) => setPlateNumber(e.target.value)}
                        placeholder="B 1234 XYZ"
                        className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Metode Pembayaran */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <h2 className="text-base font-bold text-white">
              3. Metode Pembayaran
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('manual_transfer')}
                className={`rounded-xl border p-3 text-left text-xs ${
                  paymentMethod === 'manual_transfer'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-zinc-800 bg-zinc-950'
                }`}
              >
                <p className="font-bold text-white">Transfer Bank Manual</p>
                <p className="text-zinc-400">Batas bayar 24 jam + unggah bukti</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('gateway')}
                className={`rounded-xl border p-3 text-left text-xs ${
                  paymentMethod === 'gateway'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-zinc-800 bg-zinc-950'
                }`}
              >
                <p className="font-bold text-white">QRIS / VA (Gateway)</p>
                <p className="text-zinc-400">Batas bayar 60 menit (otomatis)</p>
              </button>
            </div>
          </section>
        </div>

        {/* Ringkasan Tagihan */}
        <div className="h-fit rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
          <h2 className="text-base font-bold text-white">Ringkasan Pesanan</h2>
          <div className="mt-4 space-y-2 border-b border-zinc-800 pb-4 text-xs">
            {items.map((i) => (
              <div
                key={`${i.variant_id}-${i.is_install_package}`}
                className="flex justify-between gap-2 text-zinc-300"
              >
                <span>
                  {i.product_name} ({i.variant_name}) x{i.quantity}
                </span>
                <span className="font-semibold text-white">
                  {formatRupiah(i.price * i.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between text-zinc-400">
              <span>Subtotal Barang</span>
              <span className="text-white">{formatRupiah(subtotalItems)}</span>
            </div>
            {totalInstallFee > 0 && (
              <div className="flex justify-between text-amber-400">
                <span>Jasa Pasang Bengkel</span>
                <span>{formatRupiah(totalInstallFee)}</span>
              </div>
            )}
            {fulfillmentType === 'delivery' && (
              <div className="flex justify-between text-zinc-400">
                <span>Ongkos Kirim</span>
                <span className="text-white">{formatRupiah(shippingCost)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-800 pt-3 text-base font-extrabold text-white">
              <span>Total Tagihan</span>
              <span>{formatRupiah(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 w-full rounded-xl bg-sky-500 py-3.5 text-sm font-bold text-zinc-950 hover:bg-sky-400 disabled:opacity-50"
          >
            {submitting ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}
          </button>
        </div>
      </form>
    </div>
  );
}
