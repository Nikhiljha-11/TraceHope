import { prisma } from '../lib/prisma.js';
import { serializeUser, verifyAuthToken } from '../lib/auth.js';
import { getUserVerificationState } from '../lib/verification.js';

/**
 * Verifies the Bearer JWT token and loads the live user record from MySQL.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const payload = verifyAuthToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid session.' });
    }

    if (user.status === 'Suspended') {
      return res.status(403).json({
        error: 'This account has been suspended by an administrator.',
      });
    }

    const verification = await getUserVerificationState(user);
    req.user = serializeUser(user, verification);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

/**
 * Enforces server-side Role-Based Access Control (RBAC).
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden: you do not have permission for this resource.',
      });
    }
    return next();
  };
}
