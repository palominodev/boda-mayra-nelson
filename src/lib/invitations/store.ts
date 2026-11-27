import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Guest,
  GuestInvitationDTO,
  GuestType,
  Invitation,
  InvitationStore,
  InvitationSummary,
  MessageKind,
  RSVPResponse,
  WhatsAppMessageWorkflow,
} from './types';

const defaultStorePath = fileURLToPath(new URL('../../data/invitations.json', import.meta.url));
const defaultDeadline = '2026-11-01T23:59:59-03:00';
const reminderWindowMs = 7 * 24 * 60 * 60 * 1000;

function getStorePath(): string {
  const configuredPath = process.env.INVITATION_DATA_FILE;
  if (configuredPath) {
    if (!isAbsolute(configuredPath)) throw new Error('INVITATION_DATA_FILE must be an absolute path');
    return resolve(configuredPath);
  }
  if (import.meta.env.PROD) throw new Error('INVITATION_DATA_FILE must be configured as an absolute path in production');
  if (process.env.NODE_ENV === 'test') throw new Error('INVITATION_DATA_FILE must be configured in tests to prevent modifying the development seed data');
  return defaultStorePath;
}

export function getRSVPDeadline(): string {
  const configured = process.env.RSVP_DEADLINE || defaultDeadline;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?[+-]\d{2}:\d{2}$/.test(configured) || !Number.isFinite(Date.parse(configured))) {
    throw new Error('RSVP_DEADLINE must be a valid ISO datetime with an explicit UTC offset (for example 2026-11-01T23:59:59-03:00)');
  }
  return configured;
}

function getPublicSiteUrl(): string {
  const configured = process.env.PUBLIC_SITE_URL;
  if (!configured) throw new Error('PUBLIC_SITE_URL is required to prepare manual invitation messages');
  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error('PUBLIC_SITE_URL must be an absolute HTTP(S) URL');
  }
  const localhost = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  if (import.meta.env.PROD ? url.protocol !== 'https:' : url.protocol !== 'https:' && !(url.protocol === 'http:' && localhost)) {
    throw new Error('PUBLIC_SITE_URL must use HTTPS in production; HTTP is allowed only for localhost in development');
  }
  if (url.username || url.password || url.search || url.hash) throw new Error('PUBLIC_SITE_URL must not contain credentials, query parameters, or a fragment');
  return url.toString().replace(/\/$/, '');
}

export async function readInvitationStore(): Promise<InvitationStore> {
  const storePath = getStorePath();
  try {
    const raw = await readFile(storePath, 'utf-8');
    return JSON.parse(raw) as InvitationStore;
  } catch (error) {
    throw new Error(`Unable to read invitation data at ${storePath}: ${error instanceof Error ? error.message : 'unknown error'}`);
  }
}

async function writeInvitationStore(store: InvitationStore): Promise<void> {
  const storePath = getStorePath();
  try {
    await writeFile(storePath, `${JSON.stringify(store, null, 2)}\n`, 'utf-8');
  } catch (error) {
    throw new Error(`Unable to write invitation data at ${storePath}: ${error instanceof Error ? error.message : 'unknown error'}`);
  }
}

export async function listInvitations(): Promise<Invitation[]> {
  const store = await readInvitationStore();
  return sortInvitations(store.invitations);
}

export async function getInvitationByToken(token: string): Promise<Invitation | undefined> {
  const store = await readInvitationStore();
  return store.invitations.find((invitation) => invitation.token === token);
}

export function toGuestInvitationDTO(invitation: Invitation): GuestInvitationDTO {
  return {
    token: invitation.token,
    rsvpDeadline: getRSVPDeadline(),
    groupName: invitation.groupName,
    primaryContactName: invitation.primaryContactName,
    maxPasses: invitation.maxPasses,
    guests: invitation.guests.map(({ id, fullName, type }) => ({ id, fullName, type })),
    rsvp: invitation.rsvp && {
      attending: invitation.rsvp.attending,
      respondingGuestName: invitation.rsvp.respondingGuestName,
      confirmedGuestIds: [...invitation.rsvp.confirmedGuestIds],
      dietaryNotes: [...invitation.rsvp.dietaryNotes],
      song: invitation.rsvp.song,
      wishes: invitation.rsvp.wishes,
    },
  };
}

export async function getInvitationById(id: string): Promise<Invitation | undefined> {
  const store = await readInvitationStore();
  return store.invitations.find((invitation) => invitation.id === id);
}

export async function createInvitation(input: unknown): Promise<Invitation> {
  const store = await readInvitationStore();
  const data = parseInvitationInput(input);
  const token = uniqueToken(data.token || randomUUID().replaceAll('-', ''), store.invitations);
  if (data.token && store.invitations.some((item) => item.token === data.token)) throw new Error('Invitation token already exists');
  const now = new Date().toISOString();
  const invitation: Invitation = {
    id: `inv-${randomUUID()}`,
    ...data,
    token,
    status: 'ready',
    guests: data.guests.map((guest) => ({ ...guest, rsvpStatus: 'pending' })),
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
  store.invitations.push(invitation);
  await writeInvitationStore(store);
  return invitation;
}

export async function updateInvitation(id: string, input: unknown): Promise<Invitation> {
  const store = await readInvitationStore();
  const invitation = store.invitations.find((item) => item.id === id);
  if (!invitation) throw new Error('Invitation not found');
  const data = parseInvitationInput(input, invitation.token);
  if (store.invitations.some((item) => item.id !== id && item.token === data.token)) throw new Error('Invitation token already exists');
  if (data.guests.length !== invitation.guests.length || data.guests.some((guest) => {
    const previous = invitation.guests.find((item) => item.id === guest.id);
    return !previous || previous.fullName !== guest.fullName || previous.type !== guest.type;
  })) {
    invitation.guests = data.guests.map((guest) => ({ ...guest, rsvpStatus: 'pending' }));
    invitation.rsvp = undefined;
    invitation.status = 'ready';
  } else {
    invitation.guests = data.guests.map((guest) => ({
      ...guest,
      rsvpStatus: invitation.guests.find((item) => item.id === guest.id)!.rsvpStatus,
      dietaryNotes: invitation.guests.find((item) => item.id === guest.id)!.dietaryNotes,
    }));
  }
  if (invitation.rsvp && invitation.rsvp.confirmedGuestIds.length > data.maxPasses) {
    throw new Error('Maximum passes cannot be lower than the current confirmed guest count');
  }
  Object.assign(invitation, {
    groupName: data.groupName,
    primaryContactName: data.primaryContactName,
    phoneE164: data.phoneE164,
    maxPasses: data.maxPasses,
    token: data.token,
    updatedAt: new Date().toISOString(),
  });
  await writeInvitationStore(store);
  return invitation;
}

export async function deleteInvitation(id: string): Promise<void> {
  const store = await readInvitationStore();
  const index = store.invitations.findIndex((item) => item.id === id);
  if (index < 0) throw new Error('Invitation not found');
  store.invitations.splice(index, 1);
  await writeInvitationStore(store);
}

export function summarizeInvitations(invitations: Invitation[]): InvitationSummary {
  const guests = invitations.flatMap((invitation) => invitation.guests);

  return {
    totalInvitations: invitations.length,
    totalInvitedGuests: guests.length,
    confirmedGuests: guests.filter((guest) => guest.rsvpStatus === 'confirmed').length,
    declinedGuests: guests.filter((guest) => guest.rsvpStatus === 'declined').length,
    pendingGuests: guests.filter((guest) => guest.rsvpStatus === 'pending').length,
    messagePrepared: invitations.filter((invitation) => invitation.messages.some((message) => message.status === 'prepared')).length,
    messageMarkedSent: invitations.filter((invitation) => invitation.messages.some((message) => message.status === 'marked_sent')).length,
  };
}

export async function saveRSVP(token: string, input: unknown): Promise<Invitation> {
  if (Date.now() >= Date.parse(getRSVPDeadline())) throw new Error('The RSVP deadline has passed');
  const store = await readInvitationStore();
  const invitation = store.invitations.find((candidate) => candidate.token === token);

  if (!invitation) {
    throw new Error('Invitation not found');
  }

  const payload = parseRSVPPayload(input, invitation);
  const confirmedGuestIds = payload.attending ? payload.confirmedGuestIds : [];
  const declinedGuestIds = invitation.guests
    .map((guest) => guest.id)
    .filter((guestId) => !confirmedGuestIds.includes(guestId));

  invitation.guests = invitation.guests.map((guest) => updateGuestRSVP(guest, confirmedGuestIds, declinedGuestIds, payload.dietaryNotes));
  invitation.status = 'responded';
  invitation.updatedAt = new Date().toISOString();
  invitation.rsvp = {
    submittedAt: invitation.updatedAt,
    attending: payload.attending,
    respondingGuestName: payload.respondingGuestName,
    confirmedGuestIds: payload.attending ? confirmedGuestIds : [],
    declinedGuestIds: payload.attending ? declinedGuestIds : invitation.guests.map((guest) => guest.id),
    companionNames: payload.companionNames,
    dietaryNotes: payload.dietaryNotes,
    song: payload.song,
    wishes: payload.wishes,
  };

  if (!payload.attending) {
    invitation.guests = invitation.guests.map((guest) => ({ ...guest, rsvpStatus: 'declined', dietaryNotes: [] }));
  }

  await writeInvitationStore(store);
  return invitation;
}

export function isReminderEligible(invitation: Invitation, now = Date.now()): boolean {
  const deadline = Date.parse(getRSVPDeadline());
  const existing = invitation.messages.find((message) => message.kind === 'rsvp_reminder');
  return now >= deadline - reminderWindowMs
    && now < deadline
    && existing?.status !== 'marked_sent'
    && invitation.status !== 'responded'
    && !invitation.rsvp
    && invitation.guests.some((guest) => guest.rsvpStatus === 'pending');
}

export async function prepareMessage(invitationId: string, kind: MessageKind): Promise<Invitation> {
  const siteBaseUrl = getPublicSiteUrl();
  return updateMessageWorkflow(invitationId, kind, (message, invitation) => {
    if (message.status === 'marked_sent') throw new Error('A sent message cannot be prepared again');
    if (kind === 'rsvp_reminder' && !isReminderEligible(invitation)) throw new Error('RSVP reminders are only available during the seven-day window for pending invitations');
    const messageText = buildMessageText(invitation, kind, siteBaseUrl);
    return {
      ...message,
      status: message.status === 'not_prepared' ? 'prepared' : message.status,
      preparedAt: message.preparedAt ?? new Date().toISOString(),
      messageText,
      manualSendUrl: buildWhatsAppManualUrl(invitation.phoneE164, messageText),
    };
  });
}

export async function markManualLinkOpened(invitationId: string, kind: MessageKind): Promise<Invitation> {
  return updateMessageWorkflow(invitationId, kind, (message, invitation) => {
    if (message.status === 'marked_sent') return message;
    if (kind === 'rsvp_reminder' && !isReminderEligible(invitation)) throw new Error('RSVP reminders are only available during the seven-day window for pending invitations');
    if (message.status === 'not_prepared') throw new Error('Prepare the message before opening its manual link');
    return { ...message, status: 'manual_link_opened', manualLinkOpenedAt: new Date().toISOString() };
  });
}

export async function markMessageSentManually(invitationId: string, kind: MessageKind): Promise<Invitation> {
  return updateMessageWorkflow(invitationId, kind, (message, invitation) => {
    if (message.status !== 'prepared' && message.status !== 'manual_link_opened') throw new Error('Prepare the message and open its manual link before marking it sent');
    if (kind === 'rsvp_reminder' && !isReminderEligible(invitation)) throw new Error('RSVP reminders are only available during the seven-day window for pending invitations');
    return { ...message, status: 'marked_sent', markedSentAt: new Date().toISOString() };
  });
}

async function updateMessageWorkflow(
  invitationId: string,
  kind: MessageKind,
  update: (message: WhatsAppMessageWorkflow, invitation: Invitation) => WhatsAppMessageWorkflow,
): Promise<Invitation> {
  const store = await readInvitationStore();
  const invitation = store.invitations.find((candidate) => candidate.id === invitationId);

  if (!invitation) {
    throw new Error('Invitation not found');
  }

  const existing = invitation.messages.find((message) => message.kind === kind) ?? { kind, status: 'not_prepared' as const };
  const nextMessage = update(existing, invitation);
  invitation.messages = [
    ...invitation.messages.filter((message) => message.kind !== kind),
    nextMessage,
  ];
  invitation.updatedAt = new Date().toISOString();

  await writeInvitationStore(store);
  return invitation;
}

function sortInvitations(invitations: Invitation[]): Invitation[] {
  return [...invitations].sort((a, b) => {
    const confirmedA = a.guests.filter((guest) => guest.rsvpStatus === 'confirmed').length;
    const confirmedB = b.guests.filter((guest) => guest.rsvpStatus === 'confirmed').length;
    return confirmedB - confirmedA || a.groupName.localeCompare(b.groupName);
  });
}

function updateGuestRSVP(guest: Guest, confirmedGuestIds: string[], declinedGuestIds: string[], dietaryNotes: string[]): Guest {
  if (confirmedGuestIds.includes(guest.id)) {
    return { ...guest, rsvpStatus: 'confirmed', dietaryNotes };
  }

  if (declinedGuestIds.includes(guest.id)) {
    return { ...guest, rsvpStatus: 'declined', dietaryNotes: [] };
  }

  return guest;
}

function parseRSVPPayload(input: unknown, invitation: Invitation): RSVPResponse {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Invalid RSVP payload');
  }

  const payload = input as Record<string, unknown>;
  if (typeof payload.attending !== 'boolean') {
    throw new Error('Attending must be a boolean');
  }

  const respondingGuestName = boundedString(payload.respondingGuestName, 'Responding guest name', 120, true);
  const confirmedGuestIds = stringArray(payload.confirmedGuestIds, 'Confirmed guest IDs', invitation.guests.length);
  const allowedGuestIds = new Set(invitation.guests.map((guest) => guest.id));

  if (confirmedGuestIds.some((guestId) => !allowedGuestIds.has(guestId))) {
    throw new Error('Unknown guest ID');
  }
  if (new Set(confirmedGuestIds).size !== confirmedGuestIds.length) {
    throw new Error('Duplicate guest IDs are not allowed');
  }
  if (payload.attending && confirmedGuestIds.length === 0) {
    throw new Error('At least one guest must be confirmed');
  }
  if (confirmedGuestIds.length > invitation.maxPasses) {
    throw new Error('Confirmed guests exceed the maximum passes');
  }

  return {
    submittedAt: new Date().toISOString(),
    attending: payload.attending,
    respondingGuestName,
    confirmedGuestIds,
    declinedGuestIds: [],
    companionNames: stringArray(payload.companionNames, 'Companion names', 10, 120),
    dietaryNotes: stringArray(payload.dietaryNotes, 'Dietary notes', 10, 200),
    song: boundedString(payload.song, 'Song', 200),
    wishes: boundedString(payload.wishes, 'Wishes', 1000),
  };
}

function boundedString(value: unknown, label: string, maxLength: number, required = false): string {
  if (value === undefined || value === null) {
    if (required) throw new Error(`${label} is required`);
    return '';
  }
  if (typeof value !== 'string') throw new Error(`${label} must be a string`);
  const normalized = value.trim();
  if (normalized.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer`);
  if (required && !normalized) throw new Error(`${label} is required`);
  return normalized;
}

function stringArray(value: unknown, label: string, maxItems: number, maxLength = 120): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new Error(`${label} must be an array of at most ${maxItems} items`);
  }
  if (value.some((item) => typeof item !== 'string')) throw new Error(`${label} must contain only strings`);
  return value.map((item) => boundedString(item, label, maxLength)).filter(Boolean);
}

interface InvitationInput {
  token: string;
  groupName: string;
  primaryContactName: string;
  phoneE164: string;
  maxPasses: number;
  guests: Array<Pick<Guest, 'id' | 'fullName' | 'type'>>;
}

function parseInvitationInput(input: unknown, fallbackToken = ''): InvitationInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid invitation payload');
  const payload = input as Record<string, unknown>;
  const groupName = boundedString(payload.groupName, 'Group name', 120, true);
  const primaryContactName = boundedString(payload.primaryContactName, 'Primary contact', 120, true);
  const phoneE164 = boundedString(payload.phoneE164, 'Phone number', 16, true);
  if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) throw new Error('Phone number must use international format, for example +5491123456789');
  const maxPasses = payload.maxPasses;
  if (!Number.isInteger(Number(maxPasses)) || Number(maxPasses) < 1 || Number(maxPasses) > 20) throw new Error('Maximum passes must be a whole number from 1 to 20');
  if (!Array.isArray(payload.guests) || payload.guests.length < 1 || payload.guests.length > 20) throw new Error('Add between 1 and 20 guests');
  const guests = payload.guests.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Guest ${index + 1} is invalid`);
    const guest = item as Record<string, unknown>;
    const fullName = boundedString(guest.fullName, `Guest ${index + 1} name`, 120, true);
    const type = guest.type;
    if (type !== 'adult' && type !== 'child') throw new Error(`Guest ${index + 1} type must be adult or child`);
    const id = guest.id === undefined ? `guest-${randomUUID()}` : boundedString(guest.id, `Guest ${index + 1} id`, 120, true);
    return { id, fullName, type: type as GuestType };
  });
  if (new Set(guests.map((guest) => guest.id)).size !== guests.length) throw new Error('Guest IDs must be unique');
  if (guests.length > Number(maxPasses)) throw new Error('Maximum passes cannot be fewer than the guests in the group');
  const token = payload.token === undefined || payload.token === '' ? fallbackToken : boundedString(payload.token, 'Token', 100, true);
  if (token && !/^[a-zA-Z0-9-]+$/.test(token)) throw new Error('Token may contain only letters, numbers, and hyphens');
  return { token, groupName, primaryContactName, phoneE164, maxPasses: Number(maxPasses), guests };
}

function uniqueToken(base: string, invitations: Invitation[]): string {
  const used = new Set(invitations.map((invitation) => invitation.token));
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

function buildMessageText(invitation: Invitation, kind: MessageKind, siteBaseUrl: string): string {
  const invitationUrl = `${siteBaseUrl}/?invitation=${encodeURIComponent(invitation.token)}`;

  if (kind === 'rsvp_reminder') {
    return `Hola ${invitation.primaryContactName}, te recordamos confirmar la asistencia de ${invitation.groupName} a la boda de Nelson y Mayra: ${invitationUrl}`;
  }

  return `Hola ${invitation.primaryContactName}, Nelson y Mayra quieren compartir su invitación de boda con ${invitation.groupName}. Confirmá asistencia acá: ${invitationUrl}`;
}

function buildWhatsAppManualUrl(phoneE164: string, messageText: string): string {
  return `https://wa.me/${phoneE164.replace(/\D/g, '')}?text=${encodeURIComponent(messageText)}`;
}
