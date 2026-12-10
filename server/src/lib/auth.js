import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const ROLE_LABELS = {
  family: 'Family Member',
  community: 'Community Member',
  admin: 'Platform Admin',
  police: 'Police Personnel (Demo)',
};

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'tracehope-dev-only-jwt-secret-change-me';
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 12);
}

export async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function serializeUser(user, verification = null) {
  const base = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role] || user.role,
    status: user.status,
    createdAt: user.createdAt || null,
    communityVerified:
      verification?.communityVerified ??
      (user.communityVerified !== undefined ? user.communityVerified : true),
    verificationStatus:
      verification?.verificationStatus ??
      user.verificationStatus ??
      'Verified',
  };

  if (verification?.verificationSummary) {
    base.verificationSummary = verification.verificationSummary;
  }

  return base;
}
