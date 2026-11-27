import type { APIRoute } from 'astro';
import { getInvitationByToken, toGuestInvitationDTO } from '../../../lib/invitations/store';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const token = params.token;

  if (!token) {
    return Response.json({ error: 'Invitation token is required' }, { status: 400 });
  }

  const invitation = await getInvitationByToken(token);

  if (!invitation) {
    return Response.json({ error: 'Invitation not found' }, { status: 404 });
  }

  return Response.json({ invitation: toGuestInvitationDTO(invitation) });
};
