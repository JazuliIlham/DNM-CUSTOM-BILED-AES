import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/store';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = readDb();

  const order = db.orders.find((o) => o.public_token === token);
  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  const items = db.order_items.filter((i) => i.order_id === order.id);
  const payment = db.payments.find((p) => p.order_id === order.id) || null;
  const booking = db.bookings.find((b) => b.order_id === order.id) || null;

  return NextResponse.json({ order, items, payment, booking });
}
