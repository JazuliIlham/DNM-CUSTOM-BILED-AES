'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Clock, Upload, CheckCircle2, Wrench, Truck } from 'lucide-react';
import { formatRupiah, formatWIB } from '@/lib/format';
import type { Order, OrderItem, Payment, InstallationBooking } from '@/lib/types';

export default function OrderStatusPage() {
  const params = useParams<{ token: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [booking, setBooking] = useState<InstallationBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

  const loadOrder = async () => {
    const res = await fetch(`/api/orders/${params.token}`);
    if (!res.ok) {
      setLoading(false);
      return;
    }
    const data = await res.json();
    setOrder(data.order);
    setItems(data.items || []);
    setPayment(data.payment);
    setBooking(data.booking);
    setLoading(false);
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.token]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setUploadMsg('Ukuran file maksimal 5 MB.');
      return;
    }

    setUploading(true);
    setUploadMsg('');
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch(`/api/orders/${params.token}/payment-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proof_url: String(reader.result) }),
      });
      if (res.ok) {
        setUploadMsg('Bukti transfer berhasil diunggah. Menunggu verifikasi admin.');
        await loadOrder();
      } else {
        setUploadMsg('Gagal mengunggah bukti transfer.');
      }
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-900" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-white">Pesanan Tidak Ditemukan</h1>
        <Link href="/katalog" className="mt-4 inline-block text-sky-400 underline">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs text-zinc-400">Kode Pesanan</p>
            <h1 className="text-xl font-extrabold text-white">{order.order_code}</h1>
          </div>
          <div className="flex gap-2">
            <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold uppercase text-sky-400">
              Status: {order.order_status}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                order.payment_status === 'paid'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : order.payment_status === 'failed'
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'bg-amber-500/15 text-amber-400'
              }`}
            >
              Bayar: {order.payment_status}
            </span>
          </div>
        </div>

        {order.payment_status === 'pending' && order.order_status !== 'cancelled' && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
            <Clock className="h-4 w-4 shrink-0" />
            <span>
              Batas waktu pembayaran:{' '}
              <strong>{formatWIB(order.payment_expires_at)}</strong>
            </span>
          </div>
        )}

        {/* Gateway QRIS / VA (FR-32) */}
        {order.payment_method === 'gateway' &&
          order.payment_status === 'pending' &&
          order.order_status !== 'cancelled' && (
            <div className="mt-5 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
              <h2 className="text-sm font-bold text-white">
                Pembayaran Otomatis (QRIS / Virtual Account)
              </h2>
              <p className="mt-1 text-xs text-zinc-300">
                Tagihan sebesar{' '}
                <strong className="text-white">
                  {formatRupiah(order.total_amount)}
                </strong>
                . Klik tombol di bawah untuk mensimulasikan pembayaran lunas via
                webhook Midtrans (verifikasi SHA512).
              </p>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch(
                    `/api/orders/${params.token}/simulate-gateway`,
                    { method: 'POST' }
                  );
                  if (res.ok) {
                    await loadOrder();
                  } else {
                    alert('Simulasi gagal');
                  }
                }}
                className="mt-3 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-zinc-950 hover:bg-sky-400"
              >
                Simulasikan Bayar Lunas (Webhook)
              </button>
            </div>
          )}

        {/* Transfer Manual + Unggah Bukti (FR-30) */}
        {order.payment_method === 'manual_transfer' &&
          order.payment_status === 'pending' &&
          order.order_status !== 'cancelled' && (
            <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <h2 className="text-sm font-bold text-white">
                Instruksi Transfer Manual
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Transfer tepat sebesar{' '}
                <strong className="text-white">
                  {formatRupiah(order.total_amount)}
                </strong>{' '}
                ke rekening BCA <strong>1234567890 a/n DNMCUSTOM</strong>, lalu
                unggah bukti transfer (JPG/PNG/PDF, maks 5 MB).
              </p>

              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-zinc-950 hover:bg-sky-400">
                <Upload className="h-4 w-4" />
                {uploading ? 'Mengunggah...' : 'Unggah Bukti Transfer'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {payment?.proof_url && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Bukti transfer sudah diterima,
                  menunggu verifikasi admin.
                </p>
              )}
              {uploadMsg && (
                <p className="mt-2 text-xs text-sky-400">{uploadMsg}</p>
              )}
            </div>
          )}

        {/* Info Pengiriman / Resi */}
        {order.tracking_number && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-300">
            <Truck className="h-4 w-4 shrink-0" />
            <span>
              Nomor Resi ({order.shipping_courier}):{' '}
              <strong>{order.tracking_number}</strong>
            </span>
          </div>
        )}

        {/* Info Booking Bengkel */}
        {booking && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
            <p className="flex items-center gap-1.5 font-bold text-amber-400">
              <Wrench className="h-4 w-4" /> Jadwal Pemasangan Bengkel
            </p>
            <p className="mt-1">
              Tanggal: <strong>{booking.booking_date}</strong> | Sesi:{' '}
              <strong>{booking.session} WIB</strong>
            </p>
            <p className="mt-0.5">
              Kendaraan: {booking.vehicle_brand} {booking.vehicle_model} (
              {booking.vehicle_year}) {booking.plate_number || ''}
            </p>
            <p className="mt-0.5">Status Pengerjaan: {booking.status}</p>
            {booking.qc_notes && (
              <p className="mt-1 text-emerald-300">Catatan QC: {booking.qc_notes}</p>
            )}
          </div>
        )}

        {/* Rincian Item */}
        <div className="mt-6 border-t border-zinc-800 pt-4">
          <h2 className="text-sm font-bold text-white">Rincian Item</h2>
          <div className="mt-2 space-y-2 text-xs">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between text-zinc-300">
                <span>
                  {item.product_name} ({item.variant_name}) x{item.quantity}
                  {item.is_install_package ? ' + Pasang' : ''}
                </span>
                <span className="font-semibold text-white">
                  {formatRupiah(item.line_total)}
                </span>
              </div>
            ))}
            {order.shipping_cost > 0 && (
              <div className="flex justify-between text-zinc-400">
                <span>Ongkos Kirim</span>
                <span>{formatRupiah(order.shipping_cost)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-800 pt-2 text-sm font-extrabold text-white">
              <span>Total</span>
              <span>{formatRupiah(order.total_amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
