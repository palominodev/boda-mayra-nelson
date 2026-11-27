import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  ADMIN_SESSION_COOKIE,
  adminCookieOptions,
  adminRequestError,
  createAdminSession,
  expiredAdminCookieOptions,
  getAdminPassword,
  isAdminSessionValid,
  verifyAdminPassword,
} from '../src/lib/admin/auth.ts';

const testPassword = 'synthetic-admin-password';
const originalPassword = process.env.ADMIN_PASSWORD;
const sessionUrl = new URL('https://example.test/admin');

function request(method: string, origin?: string): Request {
  return new Request(sessionUrl, {
    method,
    headers: origin ? { origin } : undefined,
  });
}

function responseStatus(response: Response | undefined): number | undefined {
  return response?.status;
}

beforeEach(() => {
  process.env.ADMIN_PASSWORD = testPassword;
});

afterEach(() => {
  if (originalPassword === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = originalPassword;
});

describe('admin authentication', () => {
  it('verifies only the configured password', () => {
    assert.equal(getAdminPassword(), testPassword);
    assert.equal(verifyAdminPassword(testPassword), true);
    assert.equal(verifyAdminPassword('incorrect'), false);
    assert.equal(verifyAdminPassword(undefined), false);
    assert.equal(verifyAdminPassword(42), false);

    delete process.env.ADMIN_PASSWORD;
    assert.equal(getAdminPassword(), undefined);
    assert.equal(verifyAdminPassword(testPassword), false);
  });

  it('accepts a valid signed session and rejects missing or malformed values', () => {
    const session = createAdminSession();

    assert.equal(isAdminSessionValid(session), true);
    assert.equal(isAdminSessionValid(undefined), false);
    assert.equal(isAdminSessionValid(''), false);
    assert.equal(isAdminSessionValid('not-a-session'), false);
    assert.equal(isAdminSessionValid(`${session}.extra`), false);
  });

  it('rejects expired and tampered sessions', () => {
    const expiredAt = String(Math.floor(Date.now() / 1000) - 1);
    const expiredSignature = createHmac('sha256', testPassword)
      .update(expiredAt)
      .digest('base64url');
    const validSession = createAdminSession();
    const [expiry, signature] = validSession.split('.');
    const tamperedSignature = `${signature[0] === 'a' ? 'b' : 'a'}${signature.slice(1)}`;
    const tamperedSession = `${expiry}.${tamperedSignature}`;

    assert.equal(isAdminSessionValid(`${expiredAt}.${expiredSignature}`), false);
    assert.equal(isAdminSessionValid(tamperedSession), false);
  });

  it('rejects sessions when the signing secret is unset', () => {
    const signedSession = createAdminSession();

    delete process.env.ADMIN_PASSWORD;
    assert.equal(isAdminSessionValid(signedSession), false);
    assert.equal(isAdminSessionValid(createAdminSession()), false);
  });

  it('checks authentication before enforcing same-origin policy on mutations', async () => {
    const unauthenticated = adminRequestError(request('POST', sessionUrl.origin), sessionUrl, undefined);
    assert.equal(responseStatus(unauthenticated), 401);
    assert.deepEqual(await unauthenticated?.json(), { error: 'Authentication required' });

    const session = createAdminSession();
    const crossOrigin = adminRequestError(request('POST', 'https://attacker.test'), sessionUrl, session);
    assert.equal(responseStatus(crossOrigin), 403);
    assert.deepEqual(await crossOrigin?.json(), { error: 'Same-origin request required' });

    assert.equal(adminRequestError(request('POST', sessionUrl.origin), sessionUrl, session), undefined);
    assert.equal(adminRequestError(request('GET', 'https://attacker.test'), sessionUrl, session), undefined);
    assert.equal(responseStatus(adminRequestError(request('POST'), sessionUrl, session)), 403);
    assert.equal(adminRequestError(request('POST'), sessionUrl, session, false)?.status, 403);
  });

  it('exposes stable session cookie name and security attributes', () => {
    assert.equal(ADMIN_SESSION_COOKIE, 'invitation_admin_session');
    assert.equal(adminCookieOptions(false), 'Path=/; HttpOnly; SameSite=Lax; Max-Age=28800');
    assert.equal(adminCookieOptions(true), 'Path=/; HttpOnly; SameSite=Lax; Max-Age=28800; Secure');
    assert.equal(expiredAdminCookieOptions(false), 'Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    assert.equal(expiredAdminCookieOptions(true), 'Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure');
  });
});
