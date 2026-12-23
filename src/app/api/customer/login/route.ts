import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { hashPassword } from '@/lib/seed';
import { CUSTOMER_COOKIE_NAME } from '../register/route';

export async function POST(req: NextRequest) {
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
      const customer = db.customers.find(
        (c) => c.email.toLowerCase() === email
      );
      if (!customer || customer.password_hash !== hashPassword(password)) {
        return { status: 401, data: { error: 'Email atau password salah' } };
      }

      const token = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      db.customer_sessions.push({
        token,
        customer_id: customer.id,
        expires_at: expiresAt,
      });

      return {
        status: 200,
        token,
        data: {
          customer: {
            id: customer.id,
            name: customer.name,
            email: customer.email,
            wa_number: customer.wa_number,
          },
        },
      };
    });

    if (result.status !== 200 || !('token' in result)) {
      return NextResponse.json(result.data, { status: result.status });
    }

    const res = NextResponse.json(result.data, { status: 200 });
    res.cookies.set(CUSTOMER_COOKIE_NAME, result.token!, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Gagal masuk' }, { status: 500 });
  }
}
