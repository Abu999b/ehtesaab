import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';

export async function GET() {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  return NextResponse.json({ user: { id: u.id, name: u.name, role: u.role } });
}
