import crypto from 'node:crypto';
import { env } from '../config/env.js';
import User, { ROLES } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAccessToken, signStreamToken } from '../middleware/auth.js';

const EMAIL = /^\S+@\S+\.\S+$/;

// When CREATOR_INVITE_CODE is set, only people who know it can register as creators.
function inviteCodeValid(provided) {
  const expected = env.creatorInviteCode;
  if (!expected) return true; // open signup (local development)
  const a = Buffer.from(String(provided || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const signup = asyncHandler(async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = req.body.role || ROLES.USER;

  if (username.length < 2 || username.length > 40) {
    throw ApiError.badRequest('Username must be 2 to 40 characters');
  }
  if (!EMAIL.test(email)) throw ApiError.badRequest('Invalid email address');
  if (password.length < 8) throw ApiError.badRequest('Password must be at least 8 characters');
  if (!Object.values(ROLES).includes(role)) {
    throw ApiError.badRequest(`Role must be one of: ${Object.values(ROLES).join(', ')}`);
  }

  if (role === ROLES.CREATOR && !inviteCodeValid(req.body.inviteCode)) {
    throw ApiError.forbidden('A valid invite code is required to sign up as a creator');
  }

  const user = await User.create({ username, email, password, role });
  res.status(201).json({ token: signAccessToken(user), user });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) throw ApiError.badRequest('Email and password are required');

  const user = await User.findOne({ email }).select('+password');
  const valid = user && (await user.comparePassword(password));
  if (!valid) throw ApiError.unauthorized('Invalid email or password');

  res.json({ token: signAccessToken(user), user });
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.unauthorized('User no longer exists');
  res.json({ user });
});

// Short-lived token the frontend appends as ?token= on <audio src> URLs.
export const streamToken = asyncHandler(async (req, res) => {
  res.json({ token: signStreamToken(req.user.id), expiresIn: '6h' });
});