import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { withTransaction } from '@/lib/store';
import { hashPassword } from '@/lib/seed';

export const CUSTOMER_COOKIE_NAME = 'dnmcustom_customer_session';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const waNumber = String(body.wa_number || '').trim();
    const password = String(body.password || '');

    if (!name || !email || !waNumber || password.length < 6) {
      return NextResponse.json(
        { error: 'Nama, email, nomor WA, dan password (min 6 karakter) wajib diisi' },
        { status: 400 }
      );
    }

    const result = await withTransaction((db) => {
      if (db.customers.some((c) => c.email.toLowerCase() === email)) {
        return { status: 409, data: { error: 'Email sudah terdaftar' } };
      }

      const customerId = crypto.randomUUID();
      const now = new Date().toISOString();
      const newCustomer = {
        id: customerId,
        name,
        email,
        wa_number: waNumber,
        password_hash: hashPassword(password),
        created_at: now,
      };
      db.customers.push(newCustomer);

      const token = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      db.customer_sessions.push({
        token,
        customer_id: customerId,
        expires_at: expiresAt,
      });

      return {
        status: 201,
        token,
        data: {
          customer: {
            id: newCustomer.id,
            name: newCustomer.name,
            email: newCustomer.email,
            wa_number: newCustomer.wa_number,
          },
        },
      };
    });

    if (result.status !== 201 || !('token' in result)) {
      return NextResponse.json(result.data, { status: result.status });
    }

    const res = NextResponse.json(result.data, { status: 201 });
    res.cookies.set(CUSTOMER_COOKIE_NAME, result.token!, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Gagal mendaftar' }, { status: 500 });
  }
}
