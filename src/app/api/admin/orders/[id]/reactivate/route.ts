import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction, getEffectiveStock, getWorkshopSlotAvailability } from '@/lib/store';
import { requireStaff } from '@/lib/auth';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;

  const result = await withTransaction((db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) {
      return { status: 404, data: { error: 'Pesanan tidak ditemukan' } };
    }
    if (!order.late_payment_flag) {
      return {
        status: 400,
        data: { error: 'Pesanan ini bukan antrean late payment' },
      };
    }

    const items = db.order_items.filter((i) => i.order_id === order.id);
    for (const item of items) {
      const avail = getEffectiveStock(db.variants, item.variant_id);
      if (avail < item.quantity) {
        return {
          status: 409,
          data: { error: `Stok ${item.product_name} habis, lakukan refund penuh.` },
        };
      }
    }

    const booking = db.bookings.find((b) => b.order_id === order.id);
    if (booking) {
      const slotAvail = getWorkshopSlotAvailability(db, booking.booking_date);
      const sess = slotAvail.sessions.find((s) => s.session === booking.session);
      if (!sess || sess.remaining <= 0 || sess.is_closed) {
        return {
          status: 409,
          data: { error: 'Slot bengkel sudah penuh, tawarkan reschedule atau refund jasa.' },
        };
      }
      booking.status = 'scheduled';
      booking.updated_at = new Date().toISOString();
    }

    // Potong stok kembali
    for (const item of items) {
      const variant = db.variants.find((v) => v.id === item.variant_id)!;
      const sourceId = variant.stock_source_id || variant.id;
      const source = db.variants.find((v) => v.id === sourceId)!;
      source.stock -= item.quantity * Math.max(1, variant.stock_multiplier);
    }

    order.order_status = order.fulfillment_type === 'workshop' ? 'scheduled' : 'packed';
    order.late_payment_flag = false;
    order.updated_at = new Date().toISOString();

    db.audit_logs.push({
      id: crypto.randomUUID(),
      staff_id: auth.user.id,
      staff_name: auth.user.name,
      action: 'reactivate_late_payment',
      entity_type: 'order',
      entity_id: order.order_code,
      details: 'Aktifkan kembali pesanan dari antrean late payment',
      created_at: new Date().toISOString(),
    });

    return { status: 200, data: { order } };
  });

  return NextResponse.json(result.data, { status: result.status });
}
