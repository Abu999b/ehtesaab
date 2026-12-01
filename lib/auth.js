import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const key = () => new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-change-me');
export const sign = (u) =>
  new SignJWT({ id: u.id, role: u.role, name: u.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('60d')
    .sign(key());

export async function getUser() {
  const t = cookies().get('eh')?.value;
  if (!t) return null;
  try { return (await jwtVerify(t, key())).payload; } catch { return null; }
}
// Users always get their own id. Admins may read any user's id via ?uid=
export const targetUid = (user, sp) => (user.role === 'admin' ? sp.get('uid') : user.id);
export const cookieOpts = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 60 };
