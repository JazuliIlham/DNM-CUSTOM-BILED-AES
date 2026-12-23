'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wrench, LogOut, CheckCircle2 } from 'lucide-react';

interface BookingRow {
  id: string;
  order_code: string;
  customer_name: string;
  booking_date: string;
  session: string;
  vehicle_type: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_year: string;
  plate_number?: string;
  status: string;
  qc_notes?: string;
  items: Array<{ product_name: string; variant_name: string; quantity: number }>;
}

export default function WorkshopBookingsPage() {
  const router = useRouter();
  const [date, setDate] = useState('2026-12-23');

  useEffect(() => {
    const t = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setDate(t);
  }, []);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [qcNotes, setQcNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const loadBookings = async () => {
    setLoading(true);
    const res = await fetch(`/api/workshop/bookings?date=${date}`);
    if (res.status === 401 || res.status === 403) {
      router.push('/login');
      return;
    }
    const data = await res.json();
    setBookings(data.bookings || []);
    setLoading(false);
  };

  useEffect(() => {
    loadBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const handleStatusChange = async (id: string, nextStatus: string) => {
    const res = await fetch(`/api/workshop/bookings/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: nextStatus,
        qc_notes: qcNotes[id] || undefined,
      }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || 'Gagal memperbarui status');
      return;
    }
    loadBookings();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-white">
            <Wrench className="h-6 w-6 text-amber-400" /> Jadwal Bengkel Teknisi
          </h1>
          <p className="text-xs text-zinc-400">
            Ubah status pengerjaan: scheduled → in_progress → installed + catatan QC.
          </p>
        </div>
        <button
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            router.push('/login');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-200"
        >
          <LogOut className="h-3.5 w-3.5" /> Keluar
        </button>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <label className="text-xs font-semibold text-zinc-300">Tanggal:</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
        />
      </div>

      {loading ? (
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-zinc-900" />
      ) : bookings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
          Tidak ada jadwal pemasangan pada tanggal {date}.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-400">
                    Sesi {b.session} WIB
                  </span>
                  <h2 className="mt-1 text-base font-bold text-white">
                    {b.vehicle_brand} {b.vehicle_model} ({b.vehicle_year}){' '}
                    {b.plate_number || ''}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Order: {b.order_code} · Customer: {b.customer_name}
                  </p>
                </div>
                <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold uppercase text-sky-400">
                  {b.status}
                </span>
              </div>

              <ul className="mt-3 list-disc pl-5 text-xs text-zinc-300">
                {b.items.map((item, idx) => (
                  <li key={idx}>
                    {item.product_name} ({item.variant_name}) x{item.quantity}
                  </li>
                ))}
              </ul>

              {b.status === 'scheduled' && (
                <button
                  onClick={() => handleStatusChange(b.id, 'in_progress')}
                  className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950"
                >
                  Mulai Pengerjaan (In Progress)
                </button>
              )}

              {b.status === 'in_progress' && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    placeholder="Catatan QC (mis. Cut-off rata, relay aman)..."
                    value={qcNotes[b.id] || ''}
                    onChange={(e) =>
                      setQcNotes((p) => ({ ...p, [b.id]: e.target.value }))
                    }
                    className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    onClick={() => handleStatusChange(b.id, 'installed')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Selesai Pasang (Installed)
                  </button>
                </div>
              )}

              {b.qc_notes && (
                <p className="mt-3 text-xs text-emerald-400">
                  Catatan QC: {b.qc_notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
