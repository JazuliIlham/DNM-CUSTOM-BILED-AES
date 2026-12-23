import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { withTransaction } from '@/lib/store';
import { STAFF_COOKIE_NAME } from '@/lib/auth';

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;

  if (token) {
    await withTransaction((db) => {
      const session = db.staff_sessions.find((s) => s.token === token);
      if (session) {
        session.revoked_at = new Date().toISOString();
      }
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(STAFF_COOKIE_NAME);
  return res;
}
