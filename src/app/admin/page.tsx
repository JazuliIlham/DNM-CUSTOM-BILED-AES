'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LogOut,
  Check,
  X,
  Truck,
  RefreshCw,
  Download,
  CalendarOff,
  UserPlus,
  RotateCcw,
} from 'lucide-react';
import { formatRupiah, formatWIB } from '@/lib/format';
import type { Order, ProductVariant, StaffAuditLog, WorkshopSession } from '@/lib/types';

interface EnrichedOrder extends Order {
  payment: { status: string; proof_url?: string } | null;
  booking: { id: string; booking_date: string; session: string; status: string } | null;
}

interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

interface ReportSummary {
  paid_orders_count: number;
  gross_items: number;
  gross_install: number;
  gross_shipping: number;
  gross_total: number;
  total_refunded: number;
  net_revenue: number;
  late_payment_count: number;
}

type AdminTab = 'orders' | 'stock' | 'refunds' | 'slots' | 'staff' | 'reports' | 'audit';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<EnrichedOrder[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [auditLogs, setAuditLogs] = useState<StaffAuditLog[]>([]);
  const [staffList, setStaffList] = useState<StaffRow[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [tab, setTab] = useState<AdminTab>('orders');
  const [loading, setLoading] = useState(true);
  const [resiInput, setResiInput] = useState<Record<string, string>>({});

  // Form Refund
  const [refundOrderId, setRefundOrderId] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundRef, setRefundRef] = useState('');

  // Form Slot
  const [slotDate, setSlotDate] = useState('2026-12-24');
  const [slotSession, setSlotSession] = useState<WorkshopSession>('09:00-12:00');
  const [slotClosed, setSlotClosed] = useState(true);

  // Form Staf
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPass, setStaffPass] = useState('');
  const [staffRole, setStaffRole] = useState<'technician' | 'admin'>('technician');

  const loadData = async () => {
    setLoading(true);
    const res = await fetch('/api/admin/orders');
    if (res.status === 401 || res.status === 403) {
      router.push('/login');
      return;
    }
    const data = await res.json();
    setOrders(data.orders || []);
    setVariants(data.variants || []);
    setAuditLogs(data.audit_logs || []);

    const [staffRes, repRes] = await Promise.all([
      fetch('/api/admin/staff'),
      fetch('/api/admin/reports'),
    ]);
    if (staffRes.ok) {
      const sd = await staffRes.json();
      setStaffList(sd.staff || []);
    }
    if (repRes.ok) {
      const rd = await repRes.json();
      setReport(rd.summary || null);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const handleExportCsv = () => {
    const headers = [
      'Kode',
      'Nama',
      'WA',
      'Tipe',
      'Status Order',
      'Status Bayar',
      'Total',
      'Tanggal',
    ];
    const rows = orders.map((o) => [
      o.order_code,
      `"${o.customer_name}"`,
      o.customer_wa,
      o.fulfillment_type,
      o.order_status,
      o.payment_status,
      o.total_amount,
      o.created_at,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pesanan-dnmcustom-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOrderAction = async (
    orderId: string,
    payload: Record<string, string>
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || 'Gagal memperbarui pesanan');
      return;
    }
    loadData();
  };

  const handleAdjustStock = async (variantId: string, currentStock: number) => {
    const nextStr = prompt('Masukkan stok fisik baru:', String(currentStock));
    if (nextStr === null) return;
    const reason = prompt('Alasan penyesuaian stok (wajib):');
    if (!reason) return;

    const res = await fetch(`/api/admin/variants/${variantId}/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stock: Number(nextStr), reason }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || 'Gagal mengubah stok');
      return;
    }
    loadData();
  };

  const handleCreateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: refundOrderId,
        amount: Number(refundAmount),
        reason: refundReason,
        reference_number: refundRef,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      alert(d.error || 'Gagal memproses refund');
      return;
    }
    alert('Refund berhasil dicatat.');
    setRefundAmount('');
    setRefundReason('');
    setRefundRef('');
    loadData();
  };

  const handleSlotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/slots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: slotDate,
        session: slotSession,
        is_closed: slotClosed,
      }),
    });
    if (!res.ok) {
      alert('Gagal memperbarui slot');
      return;
    }
    alert(`Slot ${slotDate} (${slotSession}) berhasil ${slotClosed ? 'ditutup' : 'dibuka'}.`);
    loadData();
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: staffName,
        email: staffEmail,
        password: staffPass,
        role: staffRole,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      alert(d.error || 'Gagal menambah staf');
      return;
    }
    setStaffName('');
    setStaffEmail('');
    setStaffPass('');
    loadData();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Panel Admin DNMCUSTOM</h1>
          <p className="text-xs text-zinc-400">
            Kelola pesanan, stok, refund, slot bengkel, staf, dan laporan keuangan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/workshop/bookings"
            className="rounded-xl border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            Jadwal Bengkel
          </Link>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {(
          [
            ['orders', `Pesanan (${orders.length})`],
            ['stock', 'Stok Varian'],
            ['refunds', 'Refund'],
            ['slots', 'Slot & Libur'],
            ['staff', 'Akun Staf'],
            ['reports', 'Laporan'],
            ['audit', 'Audit Log'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
              tab === id ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 h-48 animate-pulse rounded-2xl bg-zinc-900" />
      ) : tab === 'orders' ? (
        <div className="mt-6 space-y-4">
          <div className="flex justify-end">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5" /> Ekspor CSV
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-zinc-400">Belum ada pesanan masuk.</p>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-white">
                      {order.order_code} — {order.customer_name} ({order.customer_wa})
                    </p>
                    <p className="text-xs text-zinc-400">
                      {formatWIB(order.created_at)} | {order.fulfillment_type} | Total:{' '}
                      <strong className="text-white">
                        {formatRupiah(order.total_amount)}
                      </strong>
                    </p>
                  </div>
                  <div className="flex gap-2 text-[11px] font-bold uppercase">
                    <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-sky-400">
                      {order.order_status}
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-400">
                      {order.payment_status}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {order.payment?.proof_url && (
                    <a
                      href={order.payment.proof_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-sky-400 hover:bg-zinc-800"
                    >
                      Lihat Bukti Bayar
                    </a>
                  )}

                  <a
                    href={`https://wa.me/${order.customer_wa.replace(/^0/, '62')}?text=${encodeURIComponent(
                      `Halo ${order.customer_name}, update pesanan ${order.order_code} (Status: ${order.order_status}, Bayar: ${order.payment_status})${
                        order.tracking_number ? `, Resi: ${order.tracking_number}` : ''
                      }. Cek detail: ${
                        typeof window !== 'undefined' ? window.location.origin : ''
                      }/pesanan/${order.public_token}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20"
                  >
                    Kirim WA Update
                  </a>

                  {order.payment_status === 'pending' && (
                    <>
                      <button
                        onClick={() =>
                          handleOrderAction(order.id, { action: 'approve_payment' })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve Bayar
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt('Alasan penolakan:');
                          if (reason)
                            handleOrderAction(order.id, {
                              action: 'reject_payment',
                              reason,
                            });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" /> Tolak
                      </button>
                    </>
                  )}

                  {order.fulfillment_type === 'delivery' &&
                    order.payment_status === 'paid' &&
                    order.order_status === 'packed' && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="Nomor Resi..."
                          value={resiInput[order.id] || ''}
                          onChange={(e) =>
                            setResiInput((p) => ({ ...p, [order.id]: e.target.value }))
                          }
                          className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          onClick={() =>
                            handleOrderAction(order.id, {
                              action: 'update_status',
                              order_status: 'shipped',
                              tracking_number: resiInput[order.id] || '',
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-zinc-950"
                        >
                          <Truck className="h-3.5 w-3.5" /> Kirim
                        </button>
                      </div>
                    )}

                  {order.booking && order.booking.status === 'scheduled' && (
                    <button
                      onClick={async () => {
                        const d = prompt(
                          'Tanggal baru (YYYY-MM-DD):',
                          order.booking?.booking_date
                        );
                        if (!d) return;
                        const s = prompt(
                          'Sesi baru (09:00-12:00 atau 13:30-16:30):',
                          order.booking?.session
                        );
                        if (!s) return;
                        const res = await fetch(
                          `/api/admin/bookings/${order.booking?.id}/reschedule`,
                          {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ booking_date: d, session: s }),
                          }
                        );
                        const data = await res.json();
                        if (!res.ok) alert(data.error);
                        loadData();
                      }}
                      className="rounded-lg border border-amber-500/40 px-3 py-1.5 text-xs font-semibold text-amber-400"
                    >
                      Reschedule
                    </button>
                  )}

                  {order.late_payment_flag && (
                    <button
                      onClick={async () => {
                        const r = await fetch(
                          `/api/admin/orders/${order.id}/reactivate`,
                          { method: 'POST' }
                        );
                        const d = await r.json();
                        if (!r.ok) alert(d.error);
                        loadData();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Aktifkan Late Payment
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'stock' ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Varian</th>
                <th className="px-4 py-3">Harga</th>
                <th className="px-4 py-3">Stok Fisik</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {variants
                .filter((v) => !v.stock_source_id)
                .map((v) => (
                  <tr key={v.id} className="bg-zinc-950/60">
                    <td className="px-4 py-3 font-mono text-sky-400">{v.sku}</td>
                    <td className="px-4 py-3 text-white">{v.name}</td>
                    <td className="px-4 py-3 text-white">{formatRupiah(v.price)}</td>
                    <td className="px-4 py-3 font-bold text-white">{v.stock}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleAdjustStock(v.id, v.stock)}
                        className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700"
                      >
                        Sesuaikan Stok
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'refunds' ? (
        <form
          onSubmit={handleCreateRefund}
          className="mt-6 max-w-lg space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <RotateCcw className="h-4 w-4 text-rose-400" /> Catat Refund (FR-57)
          </h2>
          <select
            required
            value={refundOrderId}
            onChange={(e) => setRefundOrderId(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          >
            <option value="">Pilih Pesanan Lunas...</option>
            {orders
              .filter((o) => o.payment_status === 'paid')
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.order_code} — {o.customer_name} ({formatRupiah(o.total_amount)})
                </option>
              ))}
          </select>
          <input
            required
            type="number"
            placeholder="Nominal Refund (Rp)"
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          />
          <input
            required
            type="text"
            placeholder="Nomor Referensi Transfer (Wajib)"
            value={refundRef}
            onChange={(e) => setRefundRef(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          />
          <input
            required
            type="text"
            placeholder="Alasan Refund"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-rose-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-400"
          >
            Proses Refund
          </button>
        </form>
      ) : tab === 'slots' ? (
        <form
          onSubmit={handleSlotSubmit}
          className="mt-6 max-w-lg space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <CalendarOff className="h-4 w-4 text-amber-400" /> Kelola Hari Libur &amp;
            Blokir Slot (FR-43)
          </h2>
          <input
            required
            type="date"
            value={slotDate}
            onChange={(e) => setSlotDate(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          />
          <select
            value={slotSession}
            onChange={(e) => setSlotSession(e.target.value as WorkshopSession)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          >
            <option value="09:00-12:00">09:00-12:00 WIB</option>
            <option value="13:30-16:30">13:30-16:30 WIB</option>
          </select>
          <select
            value={slotClosed ? 'closed' : 'open'}
            onChange={(e) => setSlotClosed(e.target.value === 'closed')}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
          >
            <option value="closed">Tutup / Blokir Slot</option>
            <option value="open">Buka Kembali Slot</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950"
          >
            Simpan Pengaturan Slot
          </button>
        </form>
      ) : tab === 'staff' ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleCreateStaff}
            className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <UserPlus className="h-4 w-4 text-sky-400" /> Tambah Akun Staf (FR-59)
            </h2>
            <input
              required
              type="text"
              placeholder="Nama Lengkap"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <input
              required
              type="password"
              placeholder="Password (min 6 karakter)"
              value={staffPass}
              onChange={(e) => setStaffPass(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
            <select
              value={staffRole}
              onChange={(e) =>
                setStaffRole(e.target.value as 'technician' | 'admin')
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            >
              <option value="technician">Teknisi</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-zinc-950"
            >
              Buat Akun Staf
            </button>
          </form>

          <div className="space-y-2">
            {staffList.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {s.name} ({s.role})
                  </p>
                  <p className="text-zinc-400">{s.email}</p>
                </div>
                <button
                  onClick={async () => {
                    await fetch('/api/admin/staff', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ user_id: s.id, is_active: !s.is_active }),
                    });
                    loadData();
                  }}
                  className={`rounded-lg px-3 py-1.5 font-bold ${
                    s.is_active
                      ? 'bg-rose-500/20 text-rose-400'
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {s.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'reports' && report ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="text-xs text-zinc-400">Pendapatan Bersih</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-400">
              {formatRupiah(report.net_revenue)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Dari {report.paid_orders_count} pesanan lunas
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="text-xs text-zinc-400">Rincian Kotor</p>
            <p className="mt-1 text-xs text-zinc-300">
              Barang: {formatRupiah(report.gross_items)}
            </p>
            <p className="text-xs text-zinc-300">
              Jasa Pasang: {formatRupiah(report.gross_install)}
            </p>
            <p className="text-xs text-zinc-300">
              Ongkir: {formatRupiah(report.gross_shipping)}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="text-xs text-zinc-400">Refund &amp; Late Payment</p>
            <p className="mt-1 text-lg font-bold text-rose-400">
              Refund: {formatRupiah(report.total_refunded)}
            </p>
            <p className="mt-1 text-xs text-amber-400">
              Antrean Late Payment: {report.late_payment_count}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-xs"
            >
              <p className="font-bold text-white">
                {log.staff_name} — {log.action} ({log.entity_id})
              </p>
              <p className="text-zinc-400">
                {log.details} · {formatWIB(log.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
