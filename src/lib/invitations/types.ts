export type InvitationStatus = 'draft' | 'ready' | 'sent' | 'opened' | 'responded';

export type RSVPStatus = 'pending' | 'confirmed' | 'declined';

export type GuestType = 'adult' | 'child';

export type MessageKind = 'initial_invitation' | 'rsvp_reminder';

export type MessageStatus = 'not_prepared' | 'prepared' | 'manual_link_opened' | 'marked_sent';

export interface Guest {
  id: string;
  fullName: string;
  type: GuestType;
  rsvpStatus: RSVPStatus;
  dietaryNotes?: string[];
}

export interface RSVPResponse {
  submittedAt: string;
  attending: boolean;
  respondingGuestName: string;
  confirmedGuestIds: string[];
  declinedGuestIds: string[];
  companionNames: string[];
  dietaryNotes: string[];
  song?: string;
  wishes?: string;
}

export interface WhatsAppMessageWorkflow {
  kind: MessageKind;
  status: MessageStatus;
  preparedAt?: string;
  manualLinkOpenedAt?: string;
  markedSentAt?: string;
  messageText?: string;
  manualSendUrl?: string;
}

export interface Invitation {
  id: string;
  token: string;
  groupName: string;
  primaryContactName: string;
  phoneE164: string;
  maxPasses: number;
  status: InvitationStatus;
  guests: Guest[];
  rsvp?: RSVPResponse;
  messages: WhatsAppMessageWorkflow[];
  createdAt: string;
  updatedAt: string;
}

export interface GuestInvitationDTO {
  token: string;
  rsvpDeadline: string;
  groupName: string;
  primaryContactName: string;
  maxPasses: number;
  guests: Pick<Guest, 'id' | 'fullName' | 'type'>[];
  rsvp?: Pick<RSVPResponse, 'attending' | 'respondingGuestName' | 'confirmedGuestIds' | 'dietaryNotes' | 'song' | 'wishes'>;
}

export interface InvitationSummary {
  totalInvitations: number;
  totalInvitedGuests: number;
  confirmedGuests: number;
  declinedGuests: number;
  pendingGuests: number;
  messagePrepared: number;
  messageMarkedSent: number;
}

export interface InvitationStore {
  invitations: Invitation[];
}
