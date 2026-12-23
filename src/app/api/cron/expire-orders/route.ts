import { NextRequest, NextResponse } from 'next/server';
import { withTransaction } from '@/lib/store';

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET || 'dev-cron-secret';
  if (authHeader && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = Date.now();
  const expiredIds: string[] = [];

  await withTransaction((db) => {
    for (const order of db.orders) {
      if (order.order_status !== 'new' || order.payment_status !== 'pending') {
        continue;
      }

      const payment = db.payments.find((p) => p.order_id === order.id);
      // Aturan 7.5 & TC-02: Transfer manual dengan bukti tidak dibatalkan otomatis
      if (order.payment_method === 'manual_transfer' && payment?.proof_url) {
        continue;
      }

      const expiresAt = new Date(order.payment_expires_at).getTime();
      // Gateway: cron membatalkan yang berumur > 90 menit (30 menit grace setelah 60 menit)
      const graceMs = order.payment_method === 'gateway' ? 30 * 60 * 1000 : 0;
      if (now > expiresAt + graceMs) {
        order.order_status = 'cancelled';
        order.payment_status = 'failed';
        order.updated_at = new Date().toISOString();
        if (payment) {
          payment.status = 'failed';
        }

        // Kembalikan stok tepat satu kali (TC-03)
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
        if (booking && booking.status !== 'cancelled') {
          booking.status = 'cancelled';
          booking.updated_at = new Date().toISOString();
        }

        expiredIds.push(order.order_code);
      }
    }
  });

  return NextResponse.json({
    ok: true,
    cancelled_count: expiredIds.length,
    cancelled_orders: expiredIds,
  });
}
