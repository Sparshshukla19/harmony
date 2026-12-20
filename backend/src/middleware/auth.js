import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const STREAM_TOKEN_TTL = '6h';

export function signAccessToken(user) {
  return jwt.sign({ role: user.role }, env.jwtSecret, {
    subject: String(user._id),
    expiresIn: env.jwtExpiresIn,
  });
}

// <audio src> and <img src> cannot send an Authorization header, so the stream
// endpoint also accepts this narrowly-scoped token via ?token=. It is useless
// for any other API route.
export function signStreamToken(userId) {
  return jwt.sign({ purpose: 'stream' }, env.jwtSecret, {
    subject: String(userId),
    expiresIn: STREAM_TOKEN_TTL,
  });
}

function extractBearer(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function authenticate(req, { allowStreamToken }) {
  let token = extractBearer(req);
  if (!token && allowStreamToken && typeof req.query.token === 'string') {
    token = req.query.token;
  }
  if (!token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  if (payload.purpose === 'stream' && !allowStreamToken) {
    throw ApiError.unauthorized('This token can only be used for streaming');
  }

  const user = await User.findById(payload.sub).select('role username');
  if (!user) throw ApiError.unauthorized('User no longer exists');

  req.user = { id: user.id, role: user.role, username: user.username };
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  await authenticate(req, { allowStreamToken: false });
  next();
});

export const requireAuthOrStreamToken = asyncHandler(async (req, _res, next) => {
  await authenticate(req, { allowStreamToken: true });
  next();
});

export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden(`Requires role: ${roles.join(' or ')}`));
    }
    next();
  };
