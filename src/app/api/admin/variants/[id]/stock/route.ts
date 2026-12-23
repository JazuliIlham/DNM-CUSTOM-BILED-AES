import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await req.json();
  const newStock = Number(body.stock);
  const reason = String(body.reason || '').trim();

  if (!Number.isInteger(newStock) || newStock < 0 || !reason) {
    return NextResponse.json(
      { error: 'Stok baru (>= 0) dan alasan penyesuaian wajib diisi' },
      { status: 400 }
    );
  }

  const result = await withTransaction((db) => {
    const variant = db.variants.find((v) => v.id === id);
    if (!variant) {
      return { status: 404, data: { error: 'Varian tidak ditemukan' } };
    }
    const sourceId = variant.stock_source_id || variant.id;
    const source = db.variants.find((v) => v.id === sourceId)!;
    const oldStock = source.stock;
    source.stock = newStock;

    db.audit_logs.push({
      id: crypto.randomUUID(),
      staff_id: auth.user.id,
      staff_name: auth.user.name,
      action: 'adjust_stock',
      entity_type: 'variant',
      entity_id: source.sku,
      details: `Stok ${oldStock} -> ${newStock}. Alasan: ${reason}`,
      created_at: new Date().toISOString(),
    });

    return { status: 200, data: { variant: source } };
  });

  return NextResponse.json(result.data, { status: result.status });
}
