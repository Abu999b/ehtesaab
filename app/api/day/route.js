import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser, targetUid } from '@/lib/auth';
export const dynamic = 'force-dynamic';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MOD = /^[a-z]{1,20}$/;
const err = (m, s) => NextResponse.json({ error: m }, { status: s });

export async function GET(req) {
  const user = await getUser();
  if (!user) return err('Not logged in', 401);
  const sp = req.nextUrl.searchParams;
  const uid = targetUid(user, sp), date = sp.get('date') || '';
  if (!uid || !DATE.test(date)) return err('Bad request', 400);
  const doc = await (await db()).collection('days').findOne({ uid, date });
  return NextResponse.json({ data: doc?.data || {} });
}

// Admins can never write. Users can only write to their own record.
export async function PUT(req) {
  const user = await getUser();
  if (!user) return err('Not logged in', 401);
  if (user.role === 'admin') return err('Admins have read-only access.', 403);
  const { date, module, value } = await req.json().catch(() => ({}));
  if (!DATE.test(date || '') || !MOD.test(module || '')) return err('Bad request', 400);
  if (JSON.stringify(value ?? null).length > 100000) return err('Too large', 413);
  let val = value;
  if (module === 'submitted') {
    // Only today or the last 2 days can be submitted; the server stamps the time.
    const lo = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
    const hi = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    if (date < lo || date > hi) return err('You can only submit today or the last two days.', 400);
    val = { done: !!value?.done, at: new Date().toISOString() };
  }
  await (await db()).collection('days').updateOne(
    { uid: user.id, date },
    { $set: { [`data.${module}`]: val, updatedAt: new Date() } },
    { upsert: true }
  );
  return NextResponse.json({ ok: true });
}
