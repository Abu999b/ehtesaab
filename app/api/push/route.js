import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';

const err = (m, s) => NextResponse.json({ error: m }, { status: s });

export async function POST(req) {
  const user = await getUser();
  if (!user || user.role === 'admin') return err('Not allowed', 403);
  const { subscription: s } = await req.json().catch(() => ({}));
  if (!s?.endpoint || !s?.keys?.p256dh || !s?.keys?.auth) return err('Bad subscription', 400);
  await (await db()).collection('push').updateOne({ endpoint: s.endpoint }, { $set: { uid: user.id, sub: { endpoint: s.endpoint, keys: s.keys }, at: new Date() } }, { upsert: true });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req) {
  const user = await getUser();
  if (!user) return err('Not logged in', 401);
  const { endpoint } = await req.json().catch(() => ({}));
  await (await db()).collection('push').deleteOne({ endpoint, uid: user.id });
  return NextResponse.json({ ok: true });
}
