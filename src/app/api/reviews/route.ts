import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, withTransaction } from '@/lib/store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('product_id');

  const db = readDb();
  const reviews = db.reviews
    .filter((r) => (productId ? r.product_id === productId : true))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const avgRating =
    reviews.length > 0
      ? Number(
          (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        )
      : 0;

  return NextResponse.json({ reviews, avg_rating: avgRating });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const productId = String(body.product_id || '');
    const customerName = String(body.customer_name || '').trim();
    const vehicleInfo = String(body.vehicle_info || '').trim();
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const comment = String(body.comment || '').trim();

    if (!productId || !customerName || !comment) {
      return NextResponse.json(
        { error: 'Nama dan ulasan wajib diisi' },
        { status: 400 }
      );
    }

    const review = {
      id: crypto.randomUUID(),
      product_id: productId,
      customer_name: customerName,
      vehicle_info: vehicleInfo || 'Kendaraan Pelanggan',
      rating,
      comment,
      created_at: new Date().toISOString(),
    };

    await withTransaction((db) => {
      db.reviews.push(review);
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal mengirim ulasan' }, { status: 500 });
  }
}
