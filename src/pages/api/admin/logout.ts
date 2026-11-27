import type { APIRoute } from 'astro';
import { ADMIN_SESSION_COOKIE, adminRequestError, expiredAdminCookieOptions } from '../../../lib/admin/auth';

export const prerender = false;

export const POST: APIRoute = async ({ request, url, cookies }) => {
  const authError = adminRequestError(request, url, cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (authError) return authError;

  const response = Response.json({ ok: true });
  response.headers.append('Set-Cookie', `${ADMIN_SESSION_COOKIE}=; ${expiredAdminCookieOptions(url.protocol === 'https:')}`);
  return response;
};
