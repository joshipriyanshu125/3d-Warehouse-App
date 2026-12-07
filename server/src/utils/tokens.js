import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env, isProduction } from '../config/env.js';

export const REFRESH_COOKIE = 'wt_refresh';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user.id ?? user._id),
      role: user.role,
      name: user.name,
      email: user.email,
    },
    env.accessSecret,
    { expiresIn: env.accessTtl }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { sub: String(user.id ?? user._id), type: 'refresh' },
    env.refreshSecret,
    { expiresIn: env.refreshTtl }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.accessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.refreshSecret);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function durationMs(value) {
  const match = /^(\d+)([smhd])$/.exec(String(value).trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  const factors = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return amount * factors[unit];
}

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  path: '/api/auth',
  maxAge: durationMs(env.refreshTtl),
};

export function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions);
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/api/auth',
  });
}
