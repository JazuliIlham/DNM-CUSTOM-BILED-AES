import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const orderId = String(body.order_id || '');
    const amount = Number(body.amount || 0);
    const reason = String(body.reason || '').trim();
    const referenceNumber = String(body.reference_number || '').trim();

    if (!orderId || amount <= 0 || !reason || !referenceNumber) {
      return NextResponse.json(
        { error: 'Order ID, nominal, alasan, dan nomor referensi wajib diisi' },
        { status: 400 }
      );
    }

    const result = await withTransaction((db) => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) {
        return { status: 404, data: { error: 'Pesanan tidak ditemukan' } };
      }

      const paidTotal = db.payments
        .filter((p) => p.order_id === order.id && p.status === 'paid')
        .reduce((s, p) => s + p.amount, 0);

      const refundedTotal = db.refunds
        .filter((r) => r.order_id === order.id && r.status === 'completed')
        .reduce((s, r) => s + r.amount, 0);

      // TC-10 & Aturan 7.8: Total refund tidak boleh melebihi nominal yang dibayar
      if (refundedTotal + amount > paidTotal) {
        return {
          status: 422,
          data: {
            error: `Total refund (${refundedTotal + amount}) melebihi nominal yang dibayar (${paidTotal})`,
          },
        };
      }

      const now = new Date().toISOString();
      const refund = {
        id: crypto.randomUUID(),
        order_id: order.id,
        amount,
        reason,
        status: 'completed' as const,
        reference_number: referenceNumber,
        processed_by: auth.user.id,
        processed_at: now,
        created_at: now,
      };
      db.refunds.push(refund);

      if (refundedTotal + amount >= paidTotal) {
        order.payment_status = 'refunded';
        order.order_status = 'cancelled';
        order.updated_at = now;
      }

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: 'create_refund',
        entity_type: 'order',
        entity_id: order.order_code,
        details: `Refund Rp${amount} (Ref: ${referenceNumber}) - ${reason}`,
        created_at: now,
      });

      return { status: 201, data: { refund } };
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses refund' }, { status: 500 });
  }
}
