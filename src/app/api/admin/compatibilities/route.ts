import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';
import type { CompatibilityLevel } from '@/lib/types';

export async function POST(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const productId = String(body.product_id || '');
    const vehicleType = (body.vehicle_type === 'mobil' ? 'mobil' : 'motor') as
      | 'motor'
      | 'mobil';
    const brand = String(body.brand || '').trim();
    const model = String(body.model || '').trim();
    const yearStart = Number(body.year_start || 2020);
    const yearEnd = Number(body.year_end || 2026);
    const level = (body.level || 'plug_and_play') as CompatibilityLevel;
    const notes = String(body.notes || '').trim();

    if (!productId || !brand || !model) {
      return NextResponse.json(
        { error: 'Produk, merek, dan model kendaraan wajib diisi' },
        { status: 400 }
      );
    }

    await withTransaction((db) => {
      db.compatibilities.push({
        id: crypto.randomUUID(),
        product_id: productId,
        vehicle_type: vehicleType,
        brand,
        model,
        year_start: yearStart,
        year_end: yearEnd,
        level,
        notes,
      });

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: 'create_compatibility',
        entity_type: 'compatibility',
        entity_id: `${brand} ${model}`,
        details: `Tambah kompatibilitas ${brand} ${model} (${level})`,
        created_at: new Date().toISOString(),
      });
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menambah kompatibilitas' },
      { status: 500 }
    );
  }
}
