import { cookies } from 'next/headers';
import { readDb } from './store';
import type { StaffRole, StaffUser } from './types';

export const STAFF_COOKIE_NAME =
  process.env.COOKIE_NAME || 'dnmcustom_staff_session';

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 5) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function getStaffSession(): Promise<{
  user: StaffUser;
  token: string;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  if (!token) return null;

  const db = readDb();
  const session = db.staff_sessions.find((s) => s.token === token);
  if (!session) return null;
  if (session.revoked_at) return null;
  if (new Date(session.expires_at).getTime() < Date.now()) return null;

  const user = db.staff_users.find((u) => u.id === session.user_id);
  if (!user || !user.is_active) return null;

  return { user, token };
}

export async function requireStaff(
  allowedRoles: StaffRole[]
): Promise<{ user: StaffUser; token: string } | { error: string; status: 401 | 403 }> {
  const session = await getStaffSession();
  if (!session) {
    return { error: 'Belum login atau sesi berakhir', status: 401 };
  }
  if (!allowedRoles.includes(session.user.role)) {
    return { error: 'Tidak berhak mengakses resource ini', status: 403 };
  }
  return session;
}
