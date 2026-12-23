import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, withTransaction } from '@/lib/store';
import { requireStaff } from '@/lib/auth';
import { hashPassword } from '@/lib/seed';
import type { StaffRole } from '@/lib/types';

export async function GET() {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const db = readDb();
  const users = db.staff_users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    mfa_enabled: u.mfa_enabled,
    is_active: u.is_active,
    created_at: u.created_at,
  }));
  return NextResponse.json({ staff: users });
}

export async function POST(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const role = (body.role === 'admin' ? 'admin' : 'technician') as StaffRole;

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: 'Nama, email, dan password (min 6 karakter) wajib diisi' },
        { status: 400 }
      );
    }

    const result = await withTransaction((db) => {
      if (db.staff_users.some((u) => u.email.toLowerCase() === email)) {
        return { status: 409, data: { error: 'Email staf sudah terdaftar' } };
      }

      const newUser = {
        id: crypto.randomUUID(),
        name,
        email,
        password_hash: hashPassword(password),
        role,
        mfa_enabled: role === 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
      };
      db.staff_users.push(newUser);

      db.audit_logs.push({
        id: crypto.randomUUID(),
        staff_id: auth.user.id,
        staff_name: auth.user.name,
        action: 'create_staff',
        entity_type: 'staff',
        entity_id: email,
        details: `Tambah akun staf ${name} (${role})`,
        created_at: new Date().toISOString(),
      });

      return { status: 201, data: { staff: newUser } };
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch {
    return NextResponse.json({ error: 'Gagal menambah staf' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireStaff(['admin']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const userId = String(body.user_id || '');
  const isActive = Boolean(body.is_active);

  const result = await withTransaction((db) => {
    const user = db.staff_users.find((u) => u.id === userId);
    if (!user) {
      return { status: 404, data: { error: 'Staf tidak ditemukan' } };
    }
    user.is_active = isActive;

    // FR-59: Nonaktifkan akun langsung mencabut sesi
    if (!isActive) {
      const now = new Date().toISOString();
      for (const s of db.staff_sessions) {
        if (s.user_id === user.id && !s.revoked_at) {
          s.revoked_at = now;
        }
      }
    }

    db.audit_logs.push({
      id: crypto.randomUUID(),
      staff_id: auth.user.id,
      staff_name: auth.user.name,
      action: isActive ? 'activate_staff' : 'deactivate_staff',
      entity_type: 'staff',
      entity_id: user.email,
      details: `${isActive ? 'Aktifkan' : 'Nonaktifkan & cabut sesi'} akun ${user.name}`,
      created_at: new Date().toISOString(),
    });

    return { status: 200, data: { ok: true } };
  });

  return NextResponse.json(result.data, { status: result.status });
}
