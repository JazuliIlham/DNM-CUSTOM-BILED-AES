import { NextResponse } from 'next/server';
import { readDb } from '@/lib/store';
import { requireStaff } from '@/lib/auth';

export async function GET() {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = readDb();

  // Bagian 14 PRD: Pendapatan bersih bulanan, dipisah barang, jasa pasang, ongkir
  const paidOrders = db.orders.filter(
    (o) => o.payment_status === 'paid' && !o.late_payment_flag
  );
  const grossItems = paidOrders.reduce((s, o) => s + o.subtotal_items, 0);
  const grossInstall = paidOrders.reduce((s, o) => s + o.total_install_fee, 0);
  const grossShipping = paidOrders.reduce((s, o) => s + o.shipping_cost, 0);
  const grossTotal = grossItems + grossInstall + grossShipping;

  const completedRefunds = db.refunds.filter((r) => r.status === 'completed');
  const totalRefunded = completedRefunds.reduce((s, r) => s + r.amount, 0);

  const latePayments = db.orders.filter((o) => o.late_payment_flag);

  return NextResponse.json({
    summary: {
      paid_orders_count: paidOrders.length,
      gross_items: grossItems,
      gross_install: grossInstall,
      gross_shipping: grossShipping,
      gross_total: grossTotal,
      total_refunded: totalRefunded,
      net_revenue: grossTotal - totalRefunded,
      late_payment_count: latePayments.length,
    },
    refunds: completedRefunds,
    late_payments: latePayments,
  });
}
