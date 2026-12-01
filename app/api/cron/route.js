import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { pushTo } from '@/lib/push';
export const dynamic = 'force-dynamic';

// Daily reminder to users who have not yet submitted today's Ehtesaab.
// Vercel Cron calls this with "Authorization: Bearer $CRON_SECRET". External cron: /api/cron?secret=...
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  const ok = secret && (req.headers.get('authorization') === `Bearer ${secret}` || req.nextUrl.searchParams.get('secret') === secret);
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.APP_TZ || 'Asia/Kolkata' }).format(new Date());
  const d = await db();
  const users = await d.collection('users').find({ role: 'user' }, { projection: { _id: 1 } }).toArray();
  const ids = users.map((u) => String(u._id));
  const done = new Set((await d.collection('days').find({ uid: { $in: ids }, date, 'data.submitted.done': true }, { projection: { uid: 1 } }).toArray()).map((x) => x.uid));
  const pending = ids.filter((id) => !done.has(id));
  const pushed = await pushTo(d, pending, { title: 'Ehtesaab', body: 'It is 9 PM. Have you given today\u2019s Ehtesaab?', url: '/' });
  return NextResponse.json({ date, pending: pending.length, pushed });
}
