import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const user = await getUser();
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const date = req.nextUrl.searchParams.get('date') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const d = await db();
  const users = await d.collection('users').find({ role: 'user' }, { projection: { name: 1, email: 1 } }).toArray();
  const ids = users.map((u) => String(u._id));
  const [days, subs] = await Promise.all([
    d.collection('days').find({ uid: { $in: ids }, date }).toArray(),
    d.collection('push').distinct('uid', { uid: { $in: ids } }),
  ]);
  const dm = Object.fromEntries(days.map((x) => [x.uid, x.data?.submitted]));
  const ps = new Set(subs);
  return NextResponse.json({
    rows: users.map((u) => { const id = String(u._id); return { id, name: u.name, email: u.email, done: !!dm[id]?.done, at: dm[id]?.done ? dm[id].at : null, push: ps.has(id) }; }),
  });
}
