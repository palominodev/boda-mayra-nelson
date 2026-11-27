import type { APIRoute } from 'astro';
import { ADMIN_SESSION_COOKIE, adminCookieOptions, adminRequestError, createAdminSession, verifyAdminPassword } from '../../../lib/admin/auth';

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
  const originError = adminRequestError(request, url, undefined, false);
  if (originError) return originError;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: 'Enter the admin passcode.' }, { status: 400 });
  }

  const passcode = payload && typeof payload === 'object' ? (payload as Record<string, unknown>).passcode : undefined;
  if (!verifyAdminPassword(passcode)) {
    return Response.json({ error: 'Incorrect passcode or ADMIN_PASSWORD is not configured.' }, { status: 401 });
  }

  const response = Response.json({ ok: true });
  response.headers.append('Set-Cookie', `${ADMIN_SESSION_COOKIE}=${createAdminSession()}; ${adminCookieOptions(url.protocol === 'https:')}`);
  return response;
};
