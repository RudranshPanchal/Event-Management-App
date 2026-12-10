import { createHmac, timingSafeEqual } from 'node:crypto';
import { Organization } from '../models/organization.model.js';
import { HttpError } from '../utils/http.js';

const sessionAge = 7 * 24 * 60 * 60 * 1000;
const cookieName = 'fieldnote_session';
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };

function signature(payload) {
  return createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest('hex');
}

export function setSession(res, organization) {
  const payload = `${organization.id}.${Date.now() + sessionAge}`;
  res.cookie(cookieName, `${payload}.${signature(payload)}`, { ...cookieOptions, maxAge: sessionAge });
}

export async function requireOrganization(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)fieldnote_session=([^;]+)/)?.[1];
  const match = token?.match(/^([a-f\d]{24})\.(\d{13})\.([a-f\d]{64})$/);
  if (!match) throw new HttpError(401, 'Sign in to continue.');
  const [, orgId, expiry, mac] = match;
  if (Number(expiry) <= Date.now() ||
      !timingSafeEqual(Buffer.from(mac, 'hex'), Buffer.from(signature(`${orgId}.${expiry}`), 'hex'))) {
    throw new HttpError(401, 'Sign in to continue.');
  }
  req.organization = await Organization.findById(orgId);
  if (!req.organization) throw new HttpError(401, 'Sign in to continue.');
  next();
}

export function clearSession(res) {
  res.clearCookie(cookieName, cookieOptions);
}
