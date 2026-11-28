import express from 'express';
import { refreshToken } from '../controllers/refreshToken.controller.js';
import { authLimiter } from '../middleware/authRateLimiter.js';
import { verifyToken } from '../../shared/utils/jwt.js';
import tokenBlacklist from '../../domains/identity/tokens/tokenBlacklist.service.js';
import { verifyRefreshToken } from '../../shared/utils/refreshToken.js';
import logger from '../../shared/utils/logger.js';

const router = express.Router();

// POST /api/auth/refresh-token
router.post('/refresh-token', authLimiter, refreshToken);

// POST /api/auth/revoke-token — Revoke active/previous JWT sessions on server (e.g. during role-switch)
router.post('/revoke-token', authLimiter, async (req, res) => {
  const tokens = [];
  if (req.body?.token && typeof req.body.token === 'string') {
    tokens.push(req.body.token);
  }
  if (Array.isArray(req.body?.tokens)) {
    for (const t of req.body.tokens.slice(0, 10)) {
      if (t && typeof t === 'string') tokens.push(t);
    }
  }
  if (tokens.length === 0 && typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')) {
    tokens.push(req.headers.authorization.replace('Bearer ', '').trim());
  }

  try {
    await Promise.all(tokens.map(async (t) => {
      try {
        let decoded = null;
        try {
          decoded = verifyToken(t);
        } catch {
          decoded = verifyRefreshToken(t);
        }
        if (decoded?.exp) {
          await tokenBlacklist.addToken(t, decoded.exp);
        }
      } catch (err) {
        logger.debug('[Auth] Ignoring malformed/expired token during revocation:', err?.message);
      }
    }));
  } catch (err) {
    logger.warn('[Auth] Token revocation batch failed:', err?.message);
  }

  return res.status(200).json({ status: 'success', message: 'Token(s) revoked' });
});

export default router;
