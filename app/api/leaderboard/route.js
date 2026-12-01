import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser } from '@/lib/auth';
import { computeStats } from '@/lib/stats';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!(await getUser())) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  const t = req.nextUrl.searchParams.get('today') || '';
  const today = /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : new Date().toISOString().slice(0, 10);
  return NextResponse.json({ rows: await computeStats(await db(), today) });
}
