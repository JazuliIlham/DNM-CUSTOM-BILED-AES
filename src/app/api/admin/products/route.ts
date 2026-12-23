import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';
import type { ProductCategory } from '@/lib/types';

export async function POST(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const category = (body.category || 'biled') as ProductCategory;
    const shortDesc = String(body.short_description || '').trim();
    const price = Number(body.price || 0);
    const stock = Number(body.stock || 0);
    const sku = String(body.sku || '').trim();
    const installFee = Number(body.install_fee || 0);
    const imageUrl = String(body.image_url || '').trim();

    if (!name || !sku || price <= 0) {
      return NextResponse.json(
        { error: 'Nama produk, SKU, dan harga wajib diisi' },
        { status: 400 }
      );
    }

    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Math.floor(100 + Math.random() * 900);

    const now = new Date().toISOString();
    const productId = crypto.randomUUID();

    await withTransaction((db) => {
      db.products.push({
        id: productId,
        slug,
        name,
        category,
        short_description: shortDesc || `${name} resmi DNMCUSTOM.`,
        box_contents: ['1x Unit Produk', 'Kartu Garansi DNMCUSTOM'],
        electrical_notes: 'Gunakan relay set 12V untuk arus stabil.',
        installation_notes: 'Konsultasikan kecocokan reflektor sebelum pasang.',
        specs: {
          warranty_period: '12 Bulan',
        },
        is_active: true,
        created_at: now,
        updated_at: now,
      });

      db.variants.push({
        id: crypto.randomUUID(),
        product_id: productId,
        sku,
        name: 'Satuan (1 Pcs)',
        unit_label: 'Satuan',
        price,
        weight_gram: 600,
        stock,
        stock_source_id: null,
        stock_multiplier: 1,
        install_fee: installFee,
        supports_install: installFee > 0,
        is_default: true,
        is_active: true,
      });

      if (imageUrl) {
        db.media.push({
          id: crypto.randomUUID(),
          product_id: productId,
          type: 'product',
          url: imageUrl,
          caption: name,
          sort_order: 1,
        });
      }

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: 'create_product',
        entity_type: 'product',
        entity_id: sku,
        details: `Tambah produk ${name} (${sku})`,
        created_at: now,
      });
    });

    return NextResponse.json({ ok: true, slug }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal menambah produk' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const productId = String(body.product_id || '');
  const isActive = Boolean(body.is_active);

  await withTransaction((db) => {
    const prod = db.products.find((p) => p.id === productId);
    if (prod) {
      prod.is_active = isActive;
      prod.updated_at = new Date().toISOString();
    }
  });

  return NextResponse.json({ ok: true });
}
