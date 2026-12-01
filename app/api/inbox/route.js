import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  if (user.role === 'admin') return NextResponse.json({ messages: [] });
  const c = (await db()).collection('messages');
  const list = await c.find({ uid: user.id, read: false }).sort({ at: -1 }).limit(5).toArray();
  if (list.length) await c.updateMany({ _id: { $in: list.map((m) => m._id) } }, { $set: { read: true } });
  return NextResponse.json({ messages: list.map((m) => ({ id: String(m._id), text: m.text, from: m.from })) });
}
