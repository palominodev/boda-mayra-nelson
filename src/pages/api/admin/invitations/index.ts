import type { APIRoute } from 'astro';
import { ADMIN_SESSION_COOKIE, adminRequestError } from '../../../../lib/admin/auth';
import { createInvitation, listInvitations, summarizeInvitations } from '../../../../lib/invitations/store';

export const prerender = false;

export const GET: APIRoute = async ({ request, url, cookies }) => {
  const authError = adminRequestError(request, url, cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (authError) return authError;

  const invitations = await listInvitations();

  return Response.json({
    summary: summarizeInvitations(invitations),
    invitations,
  });
};

export const POST: APIRoute = async ({ request, url, cookies }) => {
  const authError = adminRequestError(request, url, cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (authError) return authError;

  try {
    const invitation = await createInvitation(await request.json());
    return Response.json({ invitation }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Unable to create invitation' }, { status: 400 });
  }
};
