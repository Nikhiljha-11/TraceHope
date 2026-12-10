import express from 'express';
import { prisma } from '../lib/prisma.js';
import { toPoliceCaseDto, toSightingDto } from '../lib/serializers.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { findCaseByIdentifier } from './caseRoutes.js';

const router = express.Router();
router.use(requireAuth, requireRole('police'));

const PUBLIC_ALERT_STATUSES = ['Approved', 'Active', 'Lead Received'];

async function writePoliceAudit({ actor, action, targetId, details }) {
  const auditCode = `AUD-${Math.floor(1010 + Math.random() * 8980)}`;
  return prisma.auditLog.create({
    data: {
      auditCode,
      category: 'POLICE_COORDINATION',
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      targetId,
      details,
    },
  });
}

/**
 * GET /api/police/dashboard
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const [assignedCount, pendingVerification, escalatedSightings] =
      await Promise.all([
        prisma.policeAssignment.count({ where: { policeUserId: req.user.id } }),
        prisma.missingCase.count({
          where: {
            forwardedToPolice: true,
            policeVerified: false,
            status: { not: 'Rejected' },
          },
        }),
        prisma.sighting.count({ where: { status: 'Escalated to Police' } }),
      ]);

    return res.json({
      stats: { assignedCount, pendingVerification, escalatedSightings },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/police/cases & GET /api/police/cases/:id
 */
router.get('/cases', async (_req, res, next) => {
  try {
    const rows = await prisma.missingCase.findMany({
      include: {
        familyUser: { select: { id: true, name: true } },
        photos: true,
        documents: true,
        updates: { orderBy: { createdAt: 'desc' } },
        policeAssignments: {
          include: { policeUser: { select: { id: true, name: true } } },
          orderBy: { assignedAt: 'desc' },
        },
        internalNotes: {
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return res.json({ cases: rows.map(toPoliceCaseDto) });
  } catch (err) {
    return next(err);
  }
});

router.get('/cases/:id', async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }
    return res.json({ case: toPoliceCaseDto(found) });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/police/cases/:id/verify
 * Police verifies forwarded FIR & document, activates alert, and notifies matching Community users.
 */
router.post('/cases/:id/verify', async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }
    if (!found.forwardedToPolice) {
      return res.status(400).json({
        error: 'This report must first be checked and forwarded by an Admin.',
      });
    }

    const { decision, verificationNote = '', publishStatus = 'Active' } =
      req.body || {};
    const isVerified = decision === 'verify';
    const nextStatus = isVerified ? publishStatus : 'Rejected';
    const trimmedNote = String(verificationNote).trim();
    const familyMsg = isVerified
      ? trimmedNote ||
        `Police coordinator verified FIR details and published community alert for ${found.city} · ${found.approximateArea}.`
      : trimmedNote ||
        'Police verification could not confirm the submitted FIR details.';

    const updated = await prisma.missingCase.update({
      where: { id: found.id },
      data: {
        status: nextStatus,
        policeVerified: isVerified,
        policeVerificationStatus: isVerified ? 'Verified' : 'Verification Rejected',
        updates: {
          create: {
            authorId: req.user.id,
            authorRole: 'Police (Demo)',
            message: familyMsg,
          },
        },
      },
      include: {
        familyUser: { select: { id: true, name: true } },
        photos: true,
        documents: true,
        updates: { orderBy: { createdAt: 'desc' } },
        policeAssignments: {
          include: { policeUser: { select: { id: true, name: true } } },
          orderBy: { assignedAt: 'desc' },
        },
        internalNotes: {
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    await prisma.notification.create({
      data: {
        userId: found.familyUserId,
        caseId: found.id,
        title: isVerified
          ? `FIR Verified & Alert Published (${found.caseCode})`
          : `FIR Verification Rejected (${found.caseCode})`,
        message: familyMsg,
      },
    });

    let notifiedCommunityCount = 0;
    if (isVerified) {
      const cityPrefs = await prisma.alertPreference.findMany({
        where: { city: found.city },
      });
      const matchingPrefs = cityPrefs.filter(
        (pref) => Array.isArray(pref.areas) && pref.areas.includes(found.approximateArea)
      );
      if (matchingPrefs.length > 0) {
        await prisma.notification.createMany({
          data: matchingPrefs.map((pref) => ({
            userId: pref.userId,
            caseId: found.id,
            title: `New Verified Area Alert: ${found.personName} (${found.caseCode})`,
            message: `Police-verified alert in ${found.city} · ${found.approximateArea}.`,
          })),
        });
        notifiedCommunityCount = matchingPrefs.length;
      }
    }

    await writePoliceAudit({
      actor: req.user,
      action: isVerified
        ? 'POLICE_VERIFIED_AND_PUBLISHED'
        : 'POLICE_VERIFICATION_REJECTED',
      targetId: found.caseCode,
      details: isVerified
        ? `Police verified FIR for ${found.caseCode} and notified ${notifiedCommunityCount} matching community user(s).`
        : `Police rejected verification for ${found.caseCode}.`,
    });

    return res.json({
      case: toPoliceCaseDto(updated),
      notifiedCommunityCount,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/police/cases/:id/notes
 * Adds a strictly confidential internal police investigation note.
 */
router.post('/cases/:id/notes', async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }

    const { text } = req.body || {};
    if (!text || String(text).trim().length < 5) {
      return res.status(400).json({
        error: 'Investigation note must be at least 5 characters.',
      });
    }

    const note = await prisma.investigationNote.create({
      data: {
        caseId: found.id,
        authorId: req.user.id,
        text: String(text).trim(),
      },
      include: { author: { select: { id: true, name: true } } },
    });

    await writePoliceAudit({
      actor: req.user,
      action: 'POLICE_INTERNAL_NOTE_ADDED',
      targetId: found.caseCode,
      details: `Confidential investigation note added to ${found.caseCode}.`,
    });

    return res.status(201).json({
      note: {
        id: note.id,
        authorName: note.author.name,
        text: note.text,
        createdAt: note.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/police/cases/:id/updates
 * Updates investigation status & publishes appropriate family-visible update.
 */
router.post('/cases/:id/updates', async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }

    const { status, familyUpdateMessage = '' } = req.body || {};
    if (status && PUBLIC_ALERT_STATUSES.includes(status) && !found.policeVerified) {
      return res.status(400).json({
        error: 'Complete FIR verification before setting an active alert status.',
      });
    }

    const trimmedMsg = String(familyUpdateMessage).trim();
    const nextStatus = status || found.status;
    const isPersonFound = nextStatus === 'Resolved';
    const message =
      trimmedMsg ||
      (isPersonFound
        ? `Good news: Case ${found.caseCode} has been marked Resolved (person safely located).`
        : `Coordinator updated investigation status to "${nextStatus}".`);

    const updated = await prisma.missingCase.update({
      where: { id: found.id },
      data: {
        status: nextStatus,
        updates: {
          create: {
            authorId: req.user.id,
            authorRole: 'Police (Demo)',
            message,
          },
        },
      },
      include: {
        familyUser: { select: { id: true, name: true } },
        photos: true,
        documents: true,
        updates: { orderBy: { createdAt: 'desc' } },
        policeAssignments: {
          include: { policeUser: { select: { id: true, name: true } } },
          orderBy: { assignedAt: 'desc' },
        },
        internalNotes: {
          include: { author: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    await prisma.notification.create({
      data: {
        userId: found.familyUserId,
        caseId: found.id,
        title: isPersonFound
          ? `Person Found — Case ${found.caseCode} Resolved`
          : `Coordinator update on ${found.caseCode}`,
        message,
      },
    });

    // If person is found (Resolved), notify matching community users that the alert is closed
    if (isPersonFound && found.policeVerified) {
      const cityPrefs = await prisma.alertPreference.findMany({
        where: { city: found.city },
      });
      const matchingPrefs = cityPrefs.filter(
        (pref) => Array.isArray(pref.areas) && pref.areas.includes(found.approximateArea)
      );
      if (matchingPrefs.length > 0) {
        await prisma.notification.createMany({
          data: matchingPrefs.map((pref) => ({
            userId: pref.userId,
            caseId: found.id,
            title: `Alert Resolved: ${found.personName} (${found.caseCode})`,
            message: `Case ${found.caseCode} in ${found.city} · ${found.approximateArea} has been marked Resolved (person safely located).`,
          })),
        });
      }
    }

    await writePoliceAudit({
      actor: req.user,
      action: `POLICE_STATUS_${nextStatus.toUpperCase().replace(/\s+/g, '_')}`,
      targetId: found.caseCode,
      details: `Police updated status (${found.status} -> ${nextStatus}).`,
    });

    return res.json({ case: toPoliceCaseDto(updated) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/police/sightings & PATCH /api/police/sightings/:id/review
 */
router.get('/sightings', async (_req, res, next) => {
  try {
    const rows = await prisma.sighting.findMany({
      where: {
        status: { in: ['Escalated to Police', 'Reviewed', 'Dismissed'] },
      },
      include: {
        missingCase: { select: { id: true, caseCode: true, personName: true } },
        reporter: { select: { id: true, name: true } },
        photos: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({
      sightings: rows.map((row) => toSightingDto(row, { includeReporter: true })),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/sightings/:id/review', async (req, res, next) => {
  try {
    const existing = await prisma.sighting.findUnique({
      where: { sightingCode: req.params.id },
      include: { missingCase: true },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Sighting not found.' });
    }

    const { status, reviewNote = '' } = req.body || {};
    const updated = await prisma.sighting.update({
      where: { id: existing.id },
      data: {
        status: String(status),
        reviewNote: String(reviewNote).trim() || existing.reviewNote,
      },
      include: {
        missingCase: { select: { id: true, caseCode: true, personName: true } },
        reporter: { select: { id: true, name: true } },
        photos: true,
      },
    });

    await writePoliceAudit({
      actor: req.user,
      action: `POLICE_SIGHTING_${String(status).toUpperCase().replace(/\s+/g, '_')}`,
      targetId: existing.sightingCode,
      details: `Police reviewed sighting ${existing.sightingCode} -> "${status}".`,
    });

    return res.json({
      sighting: toSightingDto(updated, { includeReporter: true }),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
