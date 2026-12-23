import { NextRequest, NextResponse } from 'next/server';
import { withTransaction } from '@/lib/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const body = await req.json();
    const proofUrl = String(body.proof_url || '').trim();

    if (!proofUrl) {
      return NextResponse.json(
        { error: 'Bukti transfer wajib diunggah' },
        { status: 400 }
      );
    }

    const result = await withTransaction((db) => {
      const order = db.orders.find((o) => o.public_token === token);
      if (!order) {
        return { status: 404, data: { error: 'Pesanan tidak ditemukan' } };
      }
      if (order.order_status === 'cancelled') {
        return {
          status: 400,
          data: { error: 'Pesanan sudah dibatalkan, hubungi admin via WA' },
        };
      }
      const payment = db.payments.find((p) => p.order_id === order.id);
      if (!payment) {
        return { status: 404, data: { error: 'Data pembayaran tidak ditemukan' } };
      }

      payment.proof_url = proofUrl;
      payment.proof_uploaded_at = new Date().toISOString();
      order.updated_at = new Date().toISOString();

      return { status: 200, data: { payment } };
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch {
    return NextResponse.json(
      { error: 'Gagal mengunggah bukti pembayaran' },
      { status: 500 }
    );
  }
}
