import { NextRequest, NextResponse } from 'next/server';
import { readDb, getEffectiveStock } from '@/lib/store';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = readDb();

  const product = db.products.find((p) => p.slug === slug && p.is_active);
  if (!product) {
    return NextResponse.json({ error: 'Produk tidak ditemukan' }, { status: 404 });
  }

  const variants = db.variants
    .filter((v) => v.product_id === product.id && v.is_active)
    .map((v) => ({
      ...v,
      effective_stock: getEffectiveStock(db.variants, v.id),
    }));

  const media = db.media
    .filter((m) => m.product_id === product.id)
    .sort((a, b) => a.sort_order - b.sort_order);

  const compatibilities = db.compatibilities.filter(
    (c) => c.product_id === product.id
  );

  // Cross-sell maksimal 3 produk pendamping (FR-19)
  const crossSell = db.products
    .filter((p) => p.id !== product.id && p.is_active)
    .slice(0, 3)
    .map((p) => {
      const defVar = db.variants.find((v) => v.product_id === p.id && v.is_default);
      const med = db.media.find((m) => m.product_id === p.id);
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        category: p.category,
        price: defVar?.price ?? 0,
        unit_label: defVar?.unit_label ?? 'Pcs',
        image_url: med?.url ?? '',
      };
    });

  return NextResponse.json({
    product,
    variants,
    media,
    compatibilities,
    cross_sell: crossSell,
  });
}
