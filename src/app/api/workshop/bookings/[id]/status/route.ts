import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';
import type { BookingStatus } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff(['technician', 'admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await req.json();
  const nextStatus = body.status as BookingStatus;
  const qcNotes = body.qc_notes ? String(body.qc_notes).trim() : undefined;

  const result = await withTransaction((db) => {
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) {
      return { status: 404, data: { error: 'Booking tidak ditemukan' } };
    }

    // Aturan 7.1: Teknisi hanya boleh mengubah scheduled -> in_progress -> installed
    if (auth.user.role === 'technician') {
      const validTransition =
        (booking.status === 'scheduled' && nextStatus === 'in_progress') ||
        (booking.status === 'in_progress' && nextStatus === 'installed');
      if (!validTransition) {
        return {
          status: 403,
          data: {
            error: 'Teknisi hanya boleh mengubah scheduled -> in_progress -> installed',
          },
        };
      }
    }

    booking.status = nextStatus;
    if (qcNotes !== undefined) {
      booking.qc_notes = qcNotes;
    }
    booking.technician_id = auth.user.id;
    booking.updated_at = new Date().toISOString();

    const order = db.orders.find((o) => o.id === booking.order_id);
    if (order && nextStatus === 'installed') {
      order.order_status = 'installed';
      order.updated_at = new Date().toISOString();
    }

    db.audit_logs.push({
      id: crypto.randomUUID(),
      staff_id: auth.user.id,
      staff_name: auth.user.name,
      action: 'update_booking_status',
      entity_type: 'booking',
      entity_id: order?.order_code || booking.id,
      details: `Booking ${nextStatus}${qcNotes ? ` | QC: ${qcNotes}` : ''}`,
      created_at: new Date().toISOString(),
    });

    return { status: 200, data: { booking } };
  });

  return NextResponse.json(result.data, { status: result.status });
}
