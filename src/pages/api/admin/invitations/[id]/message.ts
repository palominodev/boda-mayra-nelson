import type { APIRoute } from 'astro';
import { ADMIN_SESSION_COOKIE, adminRequestError } from '../../../../../lib/admin/auth';
import { markManualLinkOpened, markMessageSentManually, prepareMessage } from '../../../../../lib/invitations/store';
import type { MessageKind } from '../../../../../lib/invitations/types';

export const prerender = false;

const allowedKinds = new Set<MessageKind>(['initial_invitation', 'rsvp_reminder']);
const allowedActions = new Set(['prepare', 'open_manual_link', 'mark_sent']);

export const POST: APIRoute = async ({ params, request, url, cookies }) => {
  const authError = adminRequestError(request, url, cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (authError) return authError;

  const invitationId = params.id;

  if (!invitationId) {
    return Response.json({ error: 'Invitation id is required' }, { status: 400 });
  }

  try {
    const payload = await request.json();
    const kind = String(payload.kind ?? 'initial_invitation') as MessageKind;
    const action = String(payload.action ?? 'prepare');

    if (!allowedKinds.has(kind) || !allowedActions.has(action)) {
      return Response.json({ error: 'Invalid message workflow request' }, { status: 400 });
    }

    const invitation = action === 'prepare'
      ? await prepareMessage(invitationId, kind)
      : action === 'open_manual_link'
        ? await markManualLinkOpened(invitationId, kind)
        : await markMessageSentManually(invitationId, kind);

    return Response.json({ invitation });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unable to update message workflow' },
      { status: error instanceof Error && error.message === 'Invitation not found' ? 404 : 400 },
    );
  }
};
