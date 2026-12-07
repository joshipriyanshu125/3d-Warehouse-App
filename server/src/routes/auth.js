import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { createId, findById, store, toSafeUser } from '../store/memory.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  hashToken,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
});

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: emailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include a letter.')
    .regex(/[0-9]/, 'Password must include a number.'),
  title: z.string().trim().max(80).optional(),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.'),
});

const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  title: z.string().trim().max(80).optional(),
  avatarColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Avatar color must be a hex color.')
    .optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include a letter.')
    .regex(/[0-9]/, 'Password must include a number.'),
});

function issueSession(res, user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  setRefreshCookie(res, refreshToken);
  return { accessToken, refreshToken };
}

router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password, title } = req.body;

    const exists = store.users.some((item) => item.email === email);
    if (exists) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();
    const user = {
      id: createId(),
      name,
      email,
      passwordHash,
      title: title || 'Warehouse Operator',
      role: 'operator',
      avatarColor: '#2563EB',
      refreshTokenHash: undefined,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const { accessToken, refreshToken } = issueSession(res, user);
    user.refreshTokenHash = hashToken(refreshToken);
    store.users.push(user);

    return res.status(201).json({ user: toSafeUser(user), accessToken });
  })
);

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = store.users.find((item) => item.email === email);
    if (!user) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    const { accessToken, refreshToken } = issueSession(res, user);
    user.refreshTokenHash = hashToken(refreshToken);
    user.lastLoginAt = new Date();
    user.updatedAt = new Date();

    return res.json({ user: toSafeUser(user), accessToken });
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) {
      return res.status(401).json({ message: 'No refresh session found.' });
    }

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      clearRefreshCookie(res);
      return res.status(401).json({ message: 'Refresh session expired.' });
    }

    const user = findById(store.users, payload.sub);
    if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) {
      clearRefreshCookie(res);
      return res.status(401).json({ message: 'Refresh session is no longer valid.' });
    }

    const { accessToken, refreshToken } = issueSession(res, user);
    user.refreshTokenHash = hashToken(refreshToken);
    user.updatedAt = new Date();

    return res.json({ user: toSafeUser(user), accessToken });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        const user = findById(store.users, payload.sub);
        if (user && user.refreshTokenHash === hashToken(token)) {
          user.refreshTokenHash = undefined;
          user.updatedAt = new Date();
        }
      } catch {
        // Expired or malformed refresh token — clearing the cookie is enough.
      }
    }
    clearRefreshCookie(res);
    return res.json({ message: 'Signed out.' });
  })
);

router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    res.json({ user: toSafeUser(req.user) });
  })
);

router.patch(
  '/password',
  protect,
  authLimiter,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const user = findById(store.users, req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    const valid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ message: 'Your current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    const { accessToken, refreshToken } = issueSession(res, user);
    user.refreshTokenHash = hashToken(refreshToken);
    user.updatedAt = new Date();

    return res.json({
      user: toSafeUser(user),
      accessToken,
      message: 'Password updated and a fresh session was issued.',
    });
  })
);

router.patch(
  '/me',
  protect,
  validate(updateMeSchema),
  asyncHandler(async (req, res) => {
    const allowed = ['name', 'title', 'avatarColor'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) req.user[key] = req.body[key];
    }
    req.user.updatedAt = new Date();
    res.json({ user: toSafeUser(req.user) });
  })
);

export default router;
