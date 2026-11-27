import { createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'invitation_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

export function getAdminPassword(): string | undefined {
  return process.env.ADMIN_PASSWORD || undefined;
}

export function adminRequestError(
  request: Request,
  url: URL,
  session: string | undefined,
  requireSession = true,
): Response | undefined {
  if (requireSession && !isAdminSessionValid(session)) {
    return Response.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
    return Response.json({ error: 'Same-origin request required' }, { status: 403 });
  }
}

export function verifyAdminPassword(candidate: unknown): boolean {
  const expected = getAdminPassword();
  if (!expected || typeof candidate !== 'string') return false;
  const candidateBytes = Buffer.from(candidate);
  const expectedBytes = Buffer.from(expected);
  return candidateBytes.length === expectedBytes.length && timingSafeEqual(candidateBytes, expectedBytes);
}

export function createAdminSession(): string {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const value = String(expiry);
  return `${value}.${sign(value)}`;
}

export function isAdminSessionValid(value: string | undefined): boolean {
  if (!value) return false;
  const [expiry, signature, extra] = value.split('.');
  if (!expiry || !signature || extra || !/^\d+$/.test(expiry) || Number(expiry) <= Date.now() / 1000) return false;
  const expected = sign(expiry);
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export function adminCookieOptions(secure: boolean): string {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure ? '; Secure' : ''}`;
}

export function expiredAdminCookieOptions(secure: boolean): string {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}

function sign(value: string): string {
  const secret = getAdminPassword();
  if (!secret) return '';
  return createHmac('sha256', secret).update(value).digest('base64url');
}
