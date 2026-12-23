import { NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';

export async function GET() {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
    },
  });
}
