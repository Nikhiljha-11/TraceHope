import express from 'express';
import { prisma } from '../lib/prisma.js';
import {
  hashPassword,
  serializeUser,
  signAuthToken,
  verifyPassword,
} from '../lib/auth.js';
import {
  generateAuditCode,
  getUserVerificationState,
} from '../lib/verification.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

function validateVerificationProfile(rawProfile, roleLabel) {
  const phone = String(rawProfile.phone || '').trim();
  const digitsOnly = phone.replace(/\D/g, '');
  const city = String(rawProfile.city || '').trim();
  const primaryArea = String(rawProfile.primaryArea || '').trim();
  const relationOrAffiliation = String(
    rawProfile.affiliation || rawProfile.relationship || ''
  ).trim();
  const idType = String(rawProfile.idType || '').trim();
  const idReference = String(rawProfile.idReference || '').trim();
  const contextNote = String(
    rawProfile.motivation || rawProfile.purpose || ''
  ).trim();

  if (digitsOnly.length < 10) {
    return {
      error: `Please enter a valid 10-digit mobile number for ${roleLabel} verification.`,
    };
  }
  if (!city || !primaryArea) {
    return { error: 'Please select your primary city and local area.' };
  }
  if (!relationOrAffiliation) {
    return {
      error:
        roleLabel === 'family'
          ? 'Please select your relationship to the missing person.'
          : 'Please select your community role or affiliation.',
    };
  }
  if (!idType || idReference.length < 4 || idReference.length > 16) {
    return {
      error:
        'Please enter a valid ID verification reference (4 to 16 characters, e.g. last 4 digits).',
    };
  }
  if (contextNote.length < 10) {
    return {
      error:
        roleLabel === 'family'
          ? 'Please enter a brief family contact/case note (at least 10 characters).'
          : 'Please share briefly how you plan to help safely (at least 10 characters).',
    };
  }

  return {
    data: {
      phone,
      maskedPhone: `******${digitsOnly.slice(-4)}`,
      city,
      primaryArea,
      relationOrAffiliation,
      idType,
      idReference: idReference.slice(-6).toUpperCase(),
      contextNote,
    },
  };
}

/**
 * POST /api/auth/register
 * Public registration restricted strictly to 'family' and 'community' roles.
 */
router.post('/register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      communityProfile,
      familyProfile,
    } = req.body || {};

    if (role !== 'family' && role !== 'community') {
      return res.status(403).json({
        error: 'Only Family and Community accounts can be registered publicly.',
      });
    }

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    if (!password || String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    let cleanedCommunity = null;
    if (role === 'community' && communityProfile && typeof communityProfile === 'object') {
      const checked = validateVerificationProfile(communityProfile, 'community');
      if (checked.error) return res.status(400).json({ error: checked.error });
      cleanedCommunity = checked.data;
    }

    let cleanedFamily = null;
    if (role === 'family' && familyProfile && typeof familyProfile === 'object') {
      const checked = validateVerificationProfile(familyProfile, 'family');
      if (checked.error) return res.status(400).json({ error: checked.error });
      cleanedFamily = checked.data;
    }

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
      });
    }

    const passwordHash = await hashPassword(String(password));

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: String(name).trim(),
          email: normalizedEmail,
          passwordHash,
          role,
        },
      });

      if (cleanedCommunity) {
        await tx.alertPreference.upsert({
          where: { userId: createdUser.id },
          update: {
            city: cleanedCommunity.city,
            areas: [cleanedCommunity.primaryArea],
          },
          create: {
            userId: createdUser.id,
            city: cleanedCommunity.city,
            areas: [cleanedCommunity.primaryArea],
          },
        });

        await tx.auditLog.create({
          data: {
            auditCode: generateAuditCode(),
            category: 'USER_MANAGEMENT',
            action: 'COMMUNITY_VERIFICATION_SUBMITTED',
            actorId: createdUser.id,
            actorName: createdUser.name,
            actorRole: 'Community Member',
            targetId: createdUser.id,
            details: `Area: ${cleanedCommunity.city} (${cleanedCommunity.primaryArea}) | Role: ${cleanedCommunity.relationOrAffiliation} | ID: ${cleanedCommunity.idType} (${cleanedCommunity.idReference}) | Phone: ${cleanedCommunity.maskedPhone} | Note: ${cleanedCommunity.contextNote}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: createdUser.id,
            title: 'Welcome to TraceHope — Verification Pending',
            message: `Thank you for joining TraceHope! Your profile is waiting for Administrator verification. While waiting, you can view active missing-person alerts in ${cleanedCommunity.primaryArea}, ${cleanedCommunity.city}.`,
          },
        });
      }

      if (cleanedFamily) {
        await tx.auditLog.create({
          data: {
            auditCode: generateAuditCode(),
            category: 'USER_MANAGEMENT',
            action: 'FAMILY_VERIFICATION_SUBMITTED',
            actorId: createdUser.id,
            actorName: createdUser.name,
            actorRole: 'Family Member',
            targetId: createdUser.id,
            details: `Area: ${cleanedFamily.city} (${cleanedFamily.primaryArea}) | Relation: ${cleanedFamily.relationOrAffiliation} | ID: ${cleanedFamily.idType} (${cleanedFamily.idReference}) | Phone: ${cleanedFamily.maskedPhone} | Note: ${cleanedFamily.contextNote}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: createdUser.id,
            title: 'Family Account Created — TraceHope',
            message: `Your Family account is active. You can submit your missing-person report with an FIR reference for Admin and Police verification.`,
          },
        });
      }

      return createdUser;
    });

    const verification = cleanedCommunity
      ? {
          communityVerified: false,
          verificationStatus: 'Pending Verification',
          verificationSummary: `Area: ${cleanedCommunity.city} (${cleanedCommunity.primaryArea}) | Role: ${cleanedCommunity.relationOrAffiliation} | ID: ${cleanedCommunity.idType} (${cleanedCommunity.idReference}) | Phone: ${cleanedCommunity.maskedPhone}`,
        }
      : cleanedFamily
      ? {
          communityVerified: true,
          verificationStatus: 'Verified',
          verificationSummary: `Area: ${cleanedFamily.city} (${cleanedFamily.primaryArea}) | Relation: ${cleanedFamily.relationOrAffiliation} | ID: ${cleanedFamily.idType} (${cleanedFamily.idReference}) | Phone: ${cleanedFamily.maskedPhone}`,
        }
      : { communityVerified: true, verificationStatus: 'Verified' };

    const token = signAuthToken(user);
    return res.status(201).json({
      token,
      user: serializeUser(user, verification),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.status === 'Suspended') {
      return res.status(403).json({
        error: 'This account has been suspended by a platform administrator.',
      });
    }

    const valid = await verifyPassword(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const verification = await getUserVerificationState(user);
    const token = signAuthToken(user);
    return res.json({ token, user: serializeUser(user, verification) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 */
router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

export default router;
