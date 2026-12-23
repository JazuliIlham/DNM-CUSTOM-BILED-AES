import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';
import type { OrderStatus } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await req.json();
  const action = body.action as
    | 'approve_payment'
    | 'reject_payment'
    | 'update_status';
  const nextStatus = body.order_status as OrderStatus | undefined;
  const trackingNumber = body.tracking_number
    ? String(body.tracking_number).trim()
    : undefined;
  const reason = body.reason ? String(body.reason).trim() : '';

  const result = await withTransaction((db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) {
      return { status: 404, data: { error: 'Pesanan tidak ditemukan' } };
    }
    const payment = db.payments.find((p) => p.order_id === order.id);

    if (action === 'approve_payment') {
      if (payment) {
        payment.status = 'paid';
        payment.paid_at = new Date().toISOString();
        payment.verified_by = auth.user.id;
      }
      order.payment_status = 'paid';
      if (order.order_status === 'new') {
        order.order_status =
          order.fulfillment_type === 'workshop' ? 'scheduled' : 'packed';
      }
      order.updated_at = new Date().toISOString();

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: 'approve_payment',
        entity_type: 'order',
        entity_id: order.order_code,
        details: `Verifikasi pembayaran lunas`,
        created_at: new Date().toISOString(),
      });

      return { status: 200, data: { order } };
    }

    if (action === 'reject_payment') {
      if (!reason) {
        return {
          status: 400,
          data: { error: 'Alasan penolakan wajib diisi' },
        };
      }
      if (payment) {
        payment.status = 'failed';
        payment.rejection_reason = reason;
        payment.verified_by = auth.user.id;
      }
      order.payment_status = 'failed';
      order.updated_at = new Date().toISOString();

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: 'reject_payment',
        entity_type: 'order',
        entity_id: order.order_code,
        details: `Tolak pembayaran: ${reason}`,
        created_at: new Date().toISOString(),
      });

      return { status: 200, data: { order } };
    }

    if (action === 'update_status' && nextStatus) {
      // FR-54: Resi pengiriman wajib diisi saat status shipped
      if (nextStatus === 'shipped' && !trackingNumber && !order.tracking_number) {
        return {
          status: 400,
          data: { error: 'Nomor resi pengiriman wajib diisi saat status shipped' },
        };
      }
      if (trackingNumber) {
        order.tracking_number = trackingNumber;
      }
      order.order_status = nextStatus;
      order.updated_at = new Date().toISOString();

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: 'update_order_status',
        entity_type: 'order',
        entity_id: order.order_code,
        details: `Ubah status menjadi ${nextStatus}${trackingNumber ? ` (Resi: ${trackingNumber})` : ''}`,
        created_at: new Date().toISOString(),
      });

      return { status: 200, data: { order } };
    }

    return { status: 400, data: { error: 'Aksi tidak valid' } };
  });

  return NextResponse.json(result.data, { status: result.status });
}
