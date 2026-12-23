import { NextRequest, NextResponse } from 'next/server';
import { readDb, getTodayWIB } from '@/lib/store';
import { requireStaff } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = await requireStaff(['technician', 'admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date') || getTodayWIB();

  const db = readDb();
  const bookings = db.bookings
    .filter((b) => b.booking_date === date)
    .map((b) => {
      const order = db.orders.find((o) => o.id === b.order_id);
      const items = db.order_items.filter((i) => i.order_id === b.order_id);
      return {
        ...b,
        order_code: order?.order_code ?? '-',
        customer_name: order?.customer_name ?? '-',
        payment_status: order?.payment_status ?? 'pending',
        items: items.map((i) => ({
          product_name: i.product_name,
          variant_name: i.variant_name,
          quantity: i.quantity,
        })),
      };
    });

  return NextResponse.json({ date, bookings });
}
