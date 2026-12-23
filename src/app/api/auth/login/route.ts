import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { hashPassword } from '@/lib/seed';
import { STAFF_COOKIE_NAME, checkLoginRateLimit } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  if (!checkLoginRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan login. Coba lagi dalam 1 menit.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email dan password wajib diisi' },
        { status: 400 }
      );
    }

    const result = await withTransaction((db) => {
      const user = db.staff_users.find(
        (u) => u.email.toLowerCase() === email && u.is_active
      );
      if (!user || user.password_hash !== hashPassword(password)) {
        return { status: 401, data: { error: 'Email atau password salah' } };
      }

      const token = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();

      db.staff_sessions.push({
        token,
        user_id: user.id,
        role: user.role,
        expires_at: expiresAt,
      });

      return {
        status: 200,
        token,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        },
      };
    });

    if (result.status !== 200 || !('token' in result)) {
      return NextResponse.json(result.data, { status: result.status });
    }

    const res = NextResponse.json(result.data, { status: 200 });
    res.cookies.set(STAFF_COOKIE_NAME, result.token!, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 12 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Gagal login' }, { status: 500 });
  }
}
