import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser, targetUid } from '@/lib/auth';
export const dynamic = 'force-dynamic';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const uid = targetUid(user, sp), from = sp.get('from') || '', to = sp.get('to') || '';
  if (!uid || !DATE.test(from) || !DATE.test(to)) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const docs = await (await db()).collection('days').find({ uid, date: { $gte: from, $lte: to } }).limit(800).toArray();
  return NextResponse.json({ days: docs.map((d) => ({ date: d.date, data: d.data })) });
}
