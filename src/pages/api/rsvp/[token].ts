import type { APIRoute } from 'astro';
import { saveRSVP, toGuestInvitationDTO } from '../../../lib/invitations/store';

export const prerender = false;

export const POST: APIRoute = async ({ params, request }) => {
  const token = params.token;

  if (!token) {
    return Response.json({ error: 'Invitation token is required' }, { status: 400 });
  }

  try {
    const payload = await request.json();
    const invitation = await saveRSVP(token, payload);
    return Response.json({ invitation: toGuestInvitationDTO(invitation) });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unable to save RSVP' },
      { status: error instanceof Error && error.message === 'Invitation not found' ? 404 : 400 },
    );
  }
};
