import { ApiError } from '../utils/ApiError.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;

// Use with router.param('id', objectIdParam) so bad ids return 400 instead of a CastError.
export function objectIdParam(_req, _res, next, value) {
  if (!OBJECT_ID.test(String(value))) return next(ApiError.badRequest('Invalid id'));
  next();
}

export const isObjectId = (value) => OBJECT_ID.test(String(value));
