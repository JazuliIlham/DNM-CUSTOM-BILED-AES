import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('product_id');
  const vehicleType = searchParams.get('vehicle_type');
  const brand = searchParams.get('brand')?.trim().toLowerCase();
  const model = searchParams.get('model')?.trim().toLowerCase();
  const yearParam = searchParams.get('year');
  const year = yearParam ? parseInt(yearParam, 10) : null;

  const db = readDb();
  const matches = db.compatibilities.filter((c) => {
    if (productId && c.product_id !== productId) return false;
    if (vehicleType && c.vehicle_type !== vehicleType) return false;
    if (brand && !c.brand.toLowerCase().includes(brand)) return false;
    if (model && !c.model.toLowerCase().includes(model)) return false;
    if (year && (year < c.year_start || year > c.year_end)) return false;
    return true;
  });

  // FR-14: Data tidak ada tidak boleh dianggap cocok -> kembalikan level 'consult'
  if (matches.length === 0) {
    return NextResponse.json({
      found: false,
      level: 'consult',
      message:
        'Data kendaraan belum terverifikasi di sistem. Konsultasikan ke teknisi via WhatsApp sebelum membeli.',
      matches: [],
    });
  }

  return NextResponse.json({
    found: true,
    level: matches[0].level,
    matches,
  });
}
