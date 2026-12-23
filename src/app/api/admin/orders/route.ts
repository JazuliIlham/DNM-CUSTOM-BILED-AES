import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/store';
import { requireStaff } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get('status');
  const paymentFilter = searchParams.get('payment_status');

  const db = readDb();
  let orders = [...db.orders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  if (statusFilter && statusFilter !== 'all') {
    orders = orders.filter((o) => o.order_status === statusFilter);
  }
  if (paymentFilter && paymentFilter !== 'all') {
    orders = orders.filter((o) => o.payment_status === paymentFilter);
  }

  const enriched = orders.map((order) => ({
    ...order,
    items: db.order_items.filter((i) => i.order_id === order.id),
    payment: db.payments.find((p) => p.order_id === order.id) || null,
    booking: db.bookings.find((b) => b.order_id === order.id) || null,
    refunds: db.refunds.filter((r) => r.order_id === order.id),
  }));

  return NextResponse.json({
    orders: enriched,
    variants: db.variants,
    products: db.products,
    audit_logs: [...db.audit_logs].reverse().slice(0, 50),
  });
}
