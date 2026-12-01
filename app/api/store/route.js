import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser, targetUid } from '@/lib/auth';
export const dynamic = 'force-dynamic';

const KEY = /^[a-zA-Z]{1,30}$/;
// Private to the user: never readable by admins (enforced here, not just in the UI).
const PRIVATE_KEYS = new Set(['sins']);
const err = (m, s) => NextResponse.json({ error: m }, { status: s });

export async function GET(req) {
  const user = await getUser();
  if (!user) return err('Not logged in', 401);
  const sp = req.nextUrl.searchParams;
  const uid = targetUid(user, sp), key = sp.get('key') || '';
  if (!uid || !KEY.test(key)) return err('Bad request', 400);
  if (user.role === 'admin' && PRIVATE_KEYS.has(key)) return err('This section is private to the user.', 403);
  const doc = await (await db()).collection('store').findOne({ uid, key });
  return NextResponse.json({ value: doc?.value ?? null });
}

export async function PUT(req) {
  const user = await getUser();
  if (!user) return err('Not logged in', 401);
  if (user.role === 'admin') return err('Admins have read-only access.', 403);
  const { key, value } = await req.json().catch(() => ({}));
  if (!KEY.test(key || '')) return err('Bad request', 400);
  if (JSON.stringify(value ?? null).length > 500000) return err('Too large', 413);
  await (await db()).collection('store').updateOne({ uid: user.id, key }, { $set: { value, updatedAt: new Date() } }, { upsert: true });
  return NextResponse.json({ ok: true });
}
