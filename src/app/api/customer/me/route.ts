import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { readDb } from '@/lib/store';
import { CUSTOMER_COOKIE_NAME } from '../register/route';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ customer: null }, { status: 401 });
  }

  const db = readDb();
  const session = db.customer_sessions.find((s) => s.token === token);
  if (!session || new Date(session.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ customer: null }, { status: 401 });
  }

  const customer = db.customers.find((c) => c.id === session.customer_id);
  if (!customer) {
    return NextResponse.json({ customer: null }, { status: 401 });
  }

  const orders = db.orders
    .filter(
      (o) =>
        o.customer_email?.toLowerCase() === customer.email.toLowerCase() ||
        o.customer_wa === customer.wa_number
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  // Kartu Garansi Digital dari pesanan lunas
  const warranties = orders
    .filter((o) => o.payment_status === 'paid')
    .flatMap((o) => {
      const items = db.order_items.filter((i) => i.order_id === o.id);
      const booking = db.bookings.find((b) => b.order_id === o.id);
      return items.map((item) => {
        const prod = db.products.find((p) => p.id === item.product_id);
        return {
          order_code: o.order_code,
          purchase_date: o.created_at,
          product_name: item.product_name,
          variant_name: item.variant_name,
          warranty_period: prod?.specs.warranty_period || '12 Bulan',
          qc_notes: booking?.qc_notes || null,
          vehicle: booking
            ? `${booking.vehicle_brand} ${booking.vehicle_model} (${booking.vehicle_year})`
            : null,
        };
      });
    });

  // Wishlist produk
  const wishlistProducts = (customer.wishlist || [])
    .map((pid) => {
      const p = db.products.find((prod) => prod.id === pid && prod.is_active);
      if (!p) return null;
      const v = db.variants.find((vr) => vr.product_id === p.id && vr.is_default);
      const m = db.media.find((md) => md.product_id === p.id);
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        price: v?.price ?? 0,
        image_url: m?.url ?? '',
      };
    })
    .filter(Boolean);

  return NextResponse.json({
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      wa_number: customer.wa_number,
      saved_address: customer.saved_address || '',
      saved_vehicles: customer.saved_vehicles || [],
      wishlist: customer.wishlist || [],
    },
    orders,
    warranties,
    wishlist_products: wishlistProducts,
  });
}
