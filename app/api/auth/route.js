import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/mongo';
import { sign, cookieOpts } from '@/lib/auth';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  if (b.action === 'logout') {
    const res = NextResponse.json({ ok: true });
    res.cookies.set('eh', '', { path: '/', maxAge: 0 });
    return res;
  }
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 6) return bad('Enter a valid email and a password of at least 6 characters.');
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const users = (await db()).collection('users');
  let u;
  if (b.action === 'register') {
    if (await users.findOne({ email })) return bad('This email is already registered. Log in instead.', 409);
    const name = String(b.name || '').trim().slice(0, 60) || email.split('@')[0];
    const role = adminEmail && email === adminEmail ? 'admin' : 'user';
    const r = await users.insertOne({ name, email, role, hash: await bcrypt.hash(password, 10), createdAt: new Date() });
    u = { _id: r.insertedId, name, role };
  } else {
    u = await users.findOne({ email });
    if (!u || !(await bcrypt.compare(password, u.hash))) return bad('Wrong email or password.', 401);
    if (adminEmail && email === adminEmail && u.role !== 'admin') { await users.updateOne({ _id: u._id }, { $set: { role: 'admin' } }); u.role = 'admin'; }
  }
  const user = { id: String(u._id), name: u.name, role: u.role };
  const res = NextResponse.json({ user });
  res.cookies.set('eh', await sign(user), cookieOpts);
  return res;
}
