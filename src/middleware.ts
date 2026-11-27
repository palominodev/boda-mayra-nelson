import { defineMiddleware } from 'astro:middleware';
import { ADMIN_SESSION_COOKIE, adminRequestError } from './lib/admin/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const pathname = context.url.pathname;
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const isAdminApi = pathname === '/api/admin' || pathname.startsWith('/api/admin/');
  const isPublicLogin = pathname === '/admin/login' || pathname === '/api/admin/login';

  if ((!isAdminPage && !isAdminApi) || isPublicLogin) return next();

  const error = adminRequestError(
    context.request,
    context.url,
    context.cookies.get(ADMIN_SESSION_COOKIE)?.value,
  );
  if (!error) return next();

  if (isAdminApi) return error;
  return context.redirect('/admin/login', 302);
});
