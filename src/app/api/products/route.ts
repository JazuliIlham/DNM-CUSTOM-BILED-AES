import { NextRequest, NextResponse } from 'next/server';
import { readDb, getEffectiveStock } from '@/lib/store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');
  const q = searchParams.get('q')?.trim().toLowerCase();
  const vehicleType = searchParams.get('vehicle_type');
  const brand = searchParams.get('brand')?.trim().toLowerCase();
  const model = searchParams.get('model')?.trim().toLowerCase();
  const yearParam = searchParams.get('year');
  const year = yearParam ? parseInt(yearParam, 10) : null;

  const db = readDb();
  let products = db.products.filter((p) => p.is_active);

  if (category && category !== 'all') {
    products = products.filter((p) => p.category === category);
  }

  if (q) {
    products = products.filter((p) => {
      const nameMatch = p.name.toLowerCase().includes(q);
      const skuMatch = db.variants.some(
        (v) => v.product_id === p.id && v.sku.toLowerCase().includes(q)
      );
      return nameMatch || skuMatch;
    });
  }

  if (vehicleType || brand || model || year) {
    const matchingProductIds = new Set(
      db.compatibilities
        .filter((c) => {
          if (vehicleType && c.vehicle_type !== vehicleType) return false;
          if (brand && !c.brand.toLowerCase().includes(brand)) return false;
          if (model && !c.model.toLowerCase().includes(model)) return false;
          if (year && (year < c.year_start || year > c.year_end)) return false;
          return true;
        })
        .map((c) => c.product_id)
    );
    products = products.filter((p) => matchingProductIds.has(p.id));
  }

  const enriched = products.map((product) => {
    const variants = db.variants
      .filter((v) => v.product_id === product.id && v.is_active)
      .map((v) => ({
        ...v,
        effective_stock: getEffectiveStock(db.variants, v.id),
      }));
    const defaultVariant =
      variants.find((v) => v.is_default) || variants[0] || null;
    const primaryMedia =
      db.media
        .filter((m) => m.product_id === product.id)
        .sort((a, b) => a.sort_order - b.sort_order)[0] || null;
    const totalStock = variants.reduce((sum, v) => sum + v.effective_stock, 0);

    return {
      ...product,
      default_variant: defaultVariant,
      primary_media: primaryMedia,
      in_stock: totalStock > 0,
    };
  });

  return NextResponse.json({ products: enriched });
}
