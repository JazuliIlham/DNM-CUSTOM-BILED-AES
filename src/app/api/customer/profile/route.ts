import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { CUSTOMER_COOKIE_NAME } from '../register/route';

export async function PATCH(req: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: 'Belum login' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = body.action as
      | 'update_address'
      | 'add_vehicle'
      | 'remove_vehicle'
      | 'toggle_wishlist';

    const result = await withTransaction((db) => {
      const session = db.customer_sessions.find((s) => s.token === token);
      if (!session || new Date(session.expires_at).getTime() < Date.now()) {
        return { status: 401, data: { error: 'Sesi berakhir' } };
      }
      const customer = db.customers.find((c) => c.id === session.customer_id);
      if (!customer) {
        return { status: 404, data: { error: 'Pelanggan tidak ditemukan' } };
      }

      if (action === 'update_address') {
        customer.saved_address = String(body.saved_address || '').trim();
        return { status: 200, data: { ok: true } };
      }

      if (action === 'add_vehicle') {
        if (!customer.saved_vehicles) customer.saved_vehicles = [];
        customer.saved_vehicles.push({
          id: crypto.randomUUID(),
          vehicle_type: body.vehicle_type === 'mobil' ? 'mobil' : 'motor',
          brand: String(body.brand || '').trim(),
          model: String(body.model || '').trim(),
          year: String(body.year || '').trim(),
          plate_number: body.plate_number
            ? String(body.plate_number).trim()
            : undefined,
        });
        return { status: 200, data: { ok: true } };
      }

      if (action === 'remove_vehicle') {
        customer.saved_vehicles = (customer.saved_vehicles || []).filter(
          (v) => v.id !== body.vehicle_id
        );
        return { status: 200, data: { ok: true } };
      }

      if (action === 'toggle_wishlist') {
        const pid = String(body.product_id || '');
        if (!customer.wishlist) customer.wishlist = [];
        if (customer.wishlist.includes(pid)) {
          customer.wishlist = customer.wishlist.filter((id) => id !== pid);
        } else {
          customer.wishlist.push(pid);
        }
        return { status: 200, data: { ok: true, wishlist: customer.wishlist } };
      }

      return { status: 400, data: { error: 'Aksi tidak valid' } };
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui profil' }, { status: 500 });
  }
}
