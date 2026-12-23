import { NextRequest, NextResponse } from 'next/server';
import { readDb, getWorkshopSlotAvailability, getTodayWIB } from '@/lib/store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date') || getTodayWIB();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: 'Format tanggal harus YYYY-MM-DD' },
      { status: 400 }
    );
  }

  const db = readDb();
  const availability = getWorkshopSlotAvailability(db, date);
  return NextResponse.json(availability);
}
