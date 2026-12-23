import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb } from '@/lib/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = readDb();
  const order = db.orders.find((o) => o.public_token === token);
  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY || 'dev-midtrans-server-key';
  const statusCode = '200';
  const grossAmount = String(order.total_amount);
  const signatureKey = crypto
    .createHash('sha512')
    .update(order.order_code + statusCode + grossAmount + serverKey)
    .digest('hex');

  const origin = new URL(req.url).origin;
  const webhookRes = await fetch(`${origin}/api/webhooks/payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      order_id: order.order_code,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: 'settlement',
      fraud_status: 'accept',
      event_id: `sim-${order.order_code}-${Date.now()}`,
    }),
  });

  const data = await webhookRes.json();
  return NextResponse.json(data, { status: webhookRes.status });
}
