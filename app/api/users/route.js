import { NextResponse } from 'next/server';
import { db } from '@/lib/mongo';
import { getUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getUser();
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const d = await db();
  const users = await d.collection('users').find({ role: 'user' }, { projection: { hash: 0 } }).sort({ createdAt: -1 }).toArray();
  const act = await d.collection('days').aggregate([{ $group: { _id: '$uid', last: { $max: '$date' }, days: { $sum: 1 } } }]).toArray();
  const m = Object.fromEntries(act.map((a) => [a._id, a]));
  return NextResponse.json({
    users: users.map((u) => ({ id: String(u._id), name: u.name, email: u.email, joined: u.createdAt, last: m[String(u._id)]?.last || null, days: m[String(u._id)]?.days || 0 })),
  });
}
