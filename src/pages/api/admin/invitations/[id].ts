import type { APIRoute } from 'astro';
import { ADMIN_SESSION_COOKIE, adminRequestError } from '../../../../lib/admin/auth';
import { deleteInvitation, updateInvitation } from '../../../../lib/invitations/store';

export const prerender = false;

export const PUT: APIRoute = async ({ params, request, url, cookies }) => {
  const authError = adminRequestError(request, url, cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (authError) return authError;
  if (!params.id) return Response.json({ error: 'Invitation id is required' }, { status: 400 });
  try {
    const invitation = await updateInvitation(params.id, await request.json());
    return Response.json({ invitation });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update invitation';
    return Response.json({ error: message }, { status: message === 'Invitation not found' ? 404 : 400 });
  }
};

export const DELETE: APIRoute = async ({ params, request, url, cookies }) => {
  const authError = adminRequestError(request, url, cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (authError) return authError;
  if (!params.id) return Response.json({ error: 'Invitation id is required' }, { status: 400 });
  try {
    await deleteInvitation(params.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to delete invitation';
    return Response.json({ error: message }, { status: message === 'Invitation not found' ? 404 : 400 });
  }
};
