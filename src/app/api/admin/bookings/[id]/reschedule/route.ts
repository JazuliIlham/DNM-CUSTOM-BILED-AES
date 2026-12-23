import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction, getWorkshopSlotAvailability, getTodayWIB } from '@/lib/store';
import { requireStaff } from '@/lib/auth';
import type { WorkshopSession } from '@/lib/types';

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
  const newDate = String(body.booking_date || '');
  const newSession = body.session as WorkshopSession;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || newDate < getTodayWIB()) {
    return NextResponse.json({ error: 'Tanggal tujuan tidak valid' }, { status: 400 });
  }

  const result = await withTransaction((db) => {
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) {
      return { status: 404, data: { error: 'Booking tidak ditemukan' } };
    }

    const avail = getWorkshopSlotAvailability(db, newDate);
    const sess = avail.sessions.find((s) => s.session === newSession);
    if (!sess || sess.is_closed || sess.remaining <= 0) {
      return {
        status: 409,
        data: { error: 'Slot tujuan penuh atau sedang tutup' },
      };
    }

    const oldSchedule = `${booking.booking_date} (${booking.session})`;
    booking.booking_date = newDate;
    booking.session = newSession;
    booking.updated_at = new Date().toISOString();

    db.audit_logs.push({
      id: crypto.randomUUID(),
      staff_id: auth.user.id,
      staff_name: auth.user.name,
      action: 'reschedule_booking',
      entity_type: 'booking',
      entity_id: booking.id,
      details: `Reschedule dari ${oldSchedule} ke ${newDate} (${newSession})`,
      created_at: new Date().toISOString(),
    });

    return { status: 200, data: { booking } };
  });

  return NextResponse.json(result.data, { status: result.status });
}
