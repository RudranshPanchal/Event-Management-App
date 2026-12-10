import { clearSession, setSession } from '../middleware/session.js';
import { Organization } from '../models/organization.model.js';
import { checkPassword, hashPassword, placeholderHash } from '../services/password.service.js';
import { HttpError, parse } from '../utils/http.js';
import { loginSchema, signupSchema } from '../validators/auth.validator.js';

function profile(organization) {
  const { name, email, phone, logo, description } = organization;
  return { id: organization.id, name, email, phone, logo, description };
}

export async function signup(req, res) {
  const { password, ...data } = parse(signupSchema, req.body);
  const passwordHash = await hashPassword(password);
  let organization;
  try {
    organization = await Organization.create({ ...data, passwordHash });
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'An account already uses that email address.');
    throw error;
  }
  setSession(res, organization);
  res.status(201).json(profile(organization));
}

export async function login(req, res) {
  const { email, password } = parse(loginSchema, req.body);
  const organization = await Organization.findOne({ email }).select('+passwordHash');
  const valid = await checkPassword(password, organization?.passwordHash ?? placeholderHash);
  if (!organization || !valid) throw new HttpError(401, 'Email or password is incorrect.');
  setSession(res, organization);
  res.json(profile(organization));
}

export function logout(req, res) {
  clearSession(res);
  res.status(204).end();
}

export function getProfile(req, res) {
  res.json(profile(req.organization));
}
