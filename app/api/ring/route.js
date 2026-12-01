import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { db } from '@/lib/mongo';
import { getUser } from '@/lib/auth';
import { pushTo } from '@/lib/push';
export const dynamic = 'force-dynamic';

// Admin sends a custom message: push notification + in-app message (fallback when push is off)
export async function POST(req) {
  const user = await getUser();
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const { uids, message } = await req.json().catch(() => ({}));
  const text = String(message || '').trim().slice(0, 200);
  if (!Array.isArray(uids) || !uids.length || uids.length > 500 || !text) return NextResponse.json({ error: 'Choose users and write a message.' }, { status: 400 });
  const d = await db();
  const valid = (await d.collection('users').find({ _id: { $in: uids.filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x)) }, role: 'user' }, { projection: { _id: 1 } }).toArray()).map((u) => String(u._id));
  if (!valid.length) return NextResponse.json({ error: 'No valid users.' }, { status: 400 });
  await d.collection('messages').insertMany(valid.map((uid) => ({ uid, text, from: user.name, read: false, at: new Date() })));
  const pushed = await pushTo(d, valid, { title: 'Ehtesaab', body: text, url: '/' });
  return NextResponse.json({ ok: true, users: valid.length, pushed });
}
