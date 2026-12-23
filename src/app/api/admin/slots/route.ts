import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';
import type { WorkshopSession } from '@/lib/types';

export async function GET() {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const db = readDb();
  return NextResponse.json({ slots: db.workshop_slots });
}

export async function POST(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const date = String(body.date || '');
    const session = body.session as WorkshopSession;
    const isClosed = Boolean(body.is_closed);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !['09:00-12:00', '13:30-16:30'].includes(session)) {
      return NextResponse.json({ error: 'Tanggal atau sesi tidak valid' }, { status: 400 });
    }

    const slot = await withTransaction((db) => {
      const existing = db.workshop_slots.find(
        (s) => s.date === date && s.session === session
      );
      if (existing) {
        existing.is_closed = isClosed;
      } else {
        db.workshop_slots.push({
          date,
          session,
          max_capacity: 2,
          is_closed: isClosed,
        });
      }

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: isClosed ? 'close_slot' : 'open_slot',
        entity_type: 'workshop_slot',
        entity_id: `${date} ${session}`,
        details: `Slot ${date} (${session}) ${isClosed ? 'ditutup' : 'dibuka'}`,
        created_at: new Date().toISOString(),
      });

      return db.workshop_slots.find((s) => s.date === date && s.session === session);
    });

    return NextResponse.json({ slot });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui slot' }, { status: 500 });
  }
}
