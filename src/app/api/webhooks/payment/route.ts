import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const orderCode = String(payload.order_id || '');
    const statusCode = String(payload.status_code || '');
    const grossAmount = String(payload.gross_amount || '');
    const signatureKey = String(payload.signature_key || '');
    const transactionStatus = String(payload.transaction_status || '');
    const fraudStatus = String(payload.fraud_status || '');
    const eventId = String(
      payload.event_id || `${orderCode}-${transactionStatus}-${statusCode}`
    );

    const serverKey = process.env.MIDTRANS_SERVER_KEY || 'dev-midtrans-server-key';
    const expectedSignature = crypto
      .createHash('sha512')
      .update(orderCode + statusCode + grossAmount + serverKey)
      .digest('hex');

    if (signatureKey !== expectedSignature) {
      return NextResponse.json({ error: 'Signature tidak valid' }, { status: 403 });
    }

    const result = await withTransaction((db) => {
      // Idempotency check (Aturan 7.6.2 & TC-04)
      const existingEvent = db.webhook_events.find((e) => e.event_id === eventId);
      if (existingEvent) {
        return { status: 200, data: { ok: true, idempotent: true } };
      }

      const order = db.orders.find((o) => o.order_code === orderCode);
      if (!order) {
        return { status: 404, data: { error: 'Pesanan tidak ditemukan' } };
      }

      const payment = db.payments.find((p) => p.order_id === order.id);
      if (!payment) {
        return { status: 404, data: { error: 'Pembayaran tidak ditemukan' } };
      }

      // Cocokkan nominal dengan tagihan (Aturan 7.6.3 & TC-05)
      if (Math.round(Number(grossAmount)) !== order.total_amount) {
        return {
          status: 422,
          data: { error: 'Nominal tidak cocok dengan tagihan' },
        };
      }

      db.webhook_events.push({
        event_id: eventId,
        provider: 'midtrans',
        order_id: order.id,
        payload_summary: `${transactionStatus} (${statusCode})`,
        processed_at: new Date().toISOString(),
      });

      const isPaidStatus =
        transactionStatus === 'settlement' ||
        (transactionStatus === 'capture' && fraudStatus !== 'challenge');

      if (isPaidStatus) {
        // Aturan 7.7: Late payment jika order sudah cancelled
        if (order.order_status === 'cancelled') {
          payment.status = 'paid';
          payment.paid_at = new Date().toISOString();
          order.payment_status = 'paid';
          order.late_payment_flag = true;
          order.updated_at = new Date().toISOString();
          return { status: 200, data: { ok: true, late_payment: true } };
        }

        payment.status = 'paid';
        payment.paid_at = new Date().toISOString();
        order.payment_status = 'paid';
        if (order.order_status === 'new') {
          order.order_status =
            order.fulfillment_type === 'workshop' ? 'scheduled' : 'packed';
        }
        order.updated_at = new Date().toISOString();
      } else if (
        transactionStatus === 'expire' ||
        transactionStatus === 'cancel' ||
        transactionStatus === 'deny'
      ) {
        // Status paid tidak boleh mundur menjadi failed (Aturan 7.6.5)
        if (order.payment_status !== 'paid' && order.order_status !== 'cancelled') {
          payment.status = 'failed';
          order.payment_status = 'failed';
          order.order_status = 'cancelled';
          order.updated_at = new Date().toISOString();

          // Kembalikan stok tepat satu kali
          const items = db.order_items.filter((i) => i.order_id === order.id);
          for (const item of items) {
            const variant = db.variants.find((v) => v.id === item.variant_id);
            if (variant) {
              const sourceId = variant.stock_source_id || variant.id;
              const source = db.variants.find((v) => v.id === sourceId);
              if (source) {
                source.stock += item.quantity * Math.max(1, variant.stock_multiplier);
              }
            }
          }
          const booking = db.bookings.find((b) => b.order_id === order.id);
          if (booking) {
            booking.status = 'cancelled';
            booking.updated_at = new Date().toISOString();
          }
        }
      }

      return { status: 200, data: { ok: true } };
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch {
    return NextResponse.json({ error: 'Webhook error' }, { status: 500 });
  }
}
