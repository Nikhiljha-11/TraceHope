import express from 'express';
import { prisma } from '../lib/prisma.js';
import { serializeUser } from '../lib/auth.js';
import { getVerificationMapForUsers } from '../lib/verification.js';
import { toAdminCaseDto, toSightingDto } from '../lib/serializers.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { findCaseByIdentifier } from './caseRoutes.js';

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

const PUBLIC_ALERT_STATUSES = ['Approved', 'Active', 'Lead Received'];

async function writeAudit({ category, actor, action, targetId, details }) {
  const auditCode = `AUD-${Math.floor(1010 + Math.random() * 8980)}`;
  return prisma.auditLog.create({
    data: {
      auditCode,
      category,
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
 * GET /api/admin/dashboard
 */
router.get('/dashboard', async (_req, res, next) => {
  try {
    const [totalCases, pendingCases, pendingSightings, activeAlerts, flaggedCases, auditCount] =
      await Promise.all([
        prisma.missingCase.count(),
        prisma.missingCase.count({
          where: { status: { in: ['Submitted', 'Under Review'] } },
        }),
        prisma.sighting.count({
          where: { status: { in: ['Pending Review', 'Under Review'] } },
        }),
        prisma.missingCase.count({
          where: { policeVerified: true, status: { in: PUBLIC_ALERT_STATUSES } },
        }),
        prisma.missingCase.count({ where: { flagged: true } }),
        prisma.auditLog.count(),
      ]);

    return res.json({
      stats: {
        totalCases,
        pendingCases,
        pendingSightings,
        activeAlerts,
        flaggedCases,
        auditCount,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/cases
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
      },
      orderBy: { updatedAt: 'desc' },
    });
    return res.json({ cases: rows.map(toAdminCaseDto) });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/admin/cases/:id/forward
 * Admin checks the report & FIR document and forwards it to Police for FIR verification.
 */
router.post('/cases/:id/forward', async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }

    const { assignedPoliceId, moderatorNote = '' } = req.body || {};
    if (!assignedPoliceId) {
      return res.status(400).json({ error: 'Please select a Police coordinator.' });
    }

    const policeUser = await prisma.user.findUnique({
      where: { id: String(assignedPoliceId) },
    });
    if (!policeUser || policeUser.role !== 'police') {
      return res.status(400).json({ error: 'Invalid Police coordinator account.' });
    }

    const msg =
      String(moderatorNote).trim() ||
      `Admin checked report and FIR reference (${found.firReference}) and forwarded to ${policeUser.name} for verification.`;

    await prisma.policeAssignment.upsert({
      where: {
        caseId_policeUserId: {
          caseId: found.id,
          policeUserId: policeUser.id,
        },
      },
      create: { caseId: found.id, policeUserId: policeUser.id },
      update: { assignedAt: new Date() },
    });

    const updated = await prisma.missingCase.update({
      where: { id: found.id },
      data: {
        status: 'Under Review',
        forwardedToPolice: true,
        policeVerificationStatus: 'Pending Police Verification',
        updates: {
          create: {
            authorId: req.user.id,
            authorRole: 'Admin',
            message: msg,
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
      },
    });

    await prisma.notification.create({
      data: {
        userId: found.familyUserId,
        caseId: found.id,
        title: `Case ${found.caseCode} forwarded to Police for verification`,
        message: msg,
      },
    });

    await writeAudit({
      category: 'POLICE_COORDINATION',
      actor: req.user,
      action: 'FORWARDED_TO_POLICE',
      targetId: found.caseCode,
      details: `Admin checked FIR reference/document and forwarded ${found.caseCode} to ${policeUser.name}.`,
    });

    return res.json({ case: toAdminCaseDto(updated) });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/cases/:id/review
 */
router.patch('/cases/:id/review', async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }

    const { status, flagged, moderatorNote = '', publishNotification = true } =
      req.body || {};

    if (PUBLIC_ALERT_STATUSES.includes(status) && !found.policeVerified) {
      return res.status(400).json({
        error:
          'Reports must be forwarded to and verified by Police before publishing to Community alerts.',
      });
    }

    const trimmedNote = String(moderatorNote).trim();
    const updated = await prisma.missingCase.update({
      where: { id: found.id },
      data: {
        ...(status ? { status: String(status) } : {}),
        ...(flagged !== undefined ? { flagged: Boolean(flagged) } : {}),
        ...(publishNotification && (trimmedNote || (status && status !== found.status))
          ? {
              updates: {
                create: {
                  authorId: req.user.id,
                  authorRole: 'Admin',
                  message: trimmedNote || `Case status updated to "${status}".`,
                },
              },
            }
          : {}),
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
      },
    });

    if (publishNotification && (trimmedNote || (status && status !== found.status))) {
      const isPersonFound = updated.status === 'Resolved';
      await prisma.notification.create({
        data: {
          userId: found.familyUserId,
          caseId: found.id,
          title: isPersonFound
            ? `Person Found — Case ${found.caseCode} Resolved`
            : `Case ${found.caseCode} updated to ${updated.status}`,
          message:
            trimmedNote ||
            (isPersonFound
              ? `Good news: Case ${found.caseCode} has been marked Resolved (person safely located).`
              : `Your case status is now "${updated.status}".`),
        },
      });
    }

    await writeAudit({
      category: 'CASE_REVIEW',
      actor: req.user,
      action: `CASE_UPDATED_TO_${updated.status.toUpperCase().replace(/\s+/g, '_')}`,
      targetId: found.caseCode,
      details: `Status: ${found.status} -> ${updated.status}${
        updated.flagged ? ' [FLAGGED]' : ''
      }`,
    });

    return res.json({ case: toAdminCaseDto(updated) });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/cases/:id/requests/:requestId
 * Resolves a family correction or withdrawal request.
 */
router.patch('/cases/:id/requests/:requestId', async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }

    const { decision } = req.body || {};
    if (decision !== 'Approved' && decision !== 'Dismissed') {
      return res.status(400).json({ error: 'Decision must be Approved or Dismissed.' });
    }

    const existingReqs = Array.isArray(found.correctionRequests)
      ? found.correctionRequests
      : [];
    const targetReq = existingReqs.find((r) => r.id === req.params.requestId);
    if (!targetReq) {
      return res.status(404).json({ error: 'Request not found.' });
    }

    const shouldCloseForWithdrawal =
      decision === 'Approved' && targetReq.type === 'withdrawal';
    const nextReqs = existingReqs.map((r) =>
      r.id === req.params.requestId ? { ...r, status: decision } : r
    );
    const updateMessage = shouldCloseForWithdrawal
      ? 'Family withdrawal request approved. Case closed and removed from public alerts.'
      : `Family ${targetReq.type} request marked "${decision}" by moderator.`;

    const updated = await prisma.missingCase.update({
      where: { id: found.id },
      data: {
        ...(shouldCloseForWithdrawal ? { status: 'Closed' } : {}),
        correctionRequests: nextReqs,
        updates: {
          create: {
            authorId: req.user.id,
            authorRole: 'Admin',
            message: updateMessage,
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
      },
    });

    await prisma.notification.create({
      data: {
        userId: found.familyUserId,
        caseId: found.id,
        title: `${targetReq.type === 'withdrawal' ? 'Withdrawal' : 'Correction'} request ${decision}`,
        message: updateMessage,
      },
    });

    await writeAudit({
      category: 'CASE_REVIEW',
      actor: req.user,
      action: `REQUEST_${decision.toUpperCase()}`,
      targetId: found.caseCode,
      details: `${targetReq.type} request (${req.params.requestId}) marked ${decision}.`,
    });

    return res.json({ case: toAdminCaseDto(updated) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/sightings & PATCH /api/admin/sightings/:id/review
 */
router.get('/sightings', async (_req, res, next) => {
  try {
    const rows = await prisma.sighting.findMany({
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

    const { status, reviewNote = '', markCaseLeadReceived = false } = req.body || {};
    const trimmedNote = String(reviewNote).trim();

    const updated = await prisma.sighting.update({
      where: { id: existing.id },
      data: {
        status: String(status),
        reviewNote: trimmedNote || existing.reviewNote,
      },
      include: {
        missingCase: { select: { id: true, caseCode: true, personName: true } },
        reporter: { select: { id: true, name: true } },
        photos: true,
      },
    });

    if (
      markCaseLeadReceived &&
      !['Resolved', 'Closed', 'Rejected'].includes(existing.missingCase.status)
    ) {
      await prisma.missingCase.update({
        where: { id: existing.caseId },
        data: { status: 'Lead Received' },
      });
    }

    await prisma.notification.create({
      data: {
        userId: existing.reporterUserId,
        caseId: existing.caseId,
        title: `Sighting ${existing.sightingCode}: ${status}`,
        message:
          trimmedNote ||
          `Moderators updated your sighting report (${existing.sightingCode}) status to "${status}".`,
      },
    });

    await writeAudit({
      category: 'SIGHTING_REVIEW',
      actor: req.user,
      action: `SIGHTING_${String(status).toUpperCase().replace(/\s+/g, '_')}`,
      targetId: existing.sightingCode,
      details: `Sighting for ${existing.missingCase.caseCode} updated to "${status}".`,
    });

    return res.json({
      sighting: toSightingDto(updated, { includeReporter: true }),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/users, PATCH /api/admin/users/:id/status, PATCH /api/admin/users/:id/verify
 */
router.get('/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    const verificationMap = await getVerificationMapForUsers(users);
    return res.json({
      users: users.map((u) => serializeUser(u, verificationMap.get(u.id))),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/users/:id/verify', async (req, res, next) => {
  try {
    const { decision, note = '' } = req.body || {};
    if (decision !== 'approve' && decision !== 'reject') {
      return res.status(400).json({ error: "Decision must be 'approve' or 'reject'." });
    }

    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) {
      return res.status(404).json({ error: 'User not found.' });
    }
    if (target.role !== 'community') {
      return res.status(400).json({
        error: 'Only community member accounts require community verification approval.',
      });
    }

    const approved = decision === 'approve';
    const action = approved
      ? 'COMMUNITY_VERIFICATION_APPROVED'
      : 'COMMUNITY_VERIFICATION_REJECTED';

    await writeAudit({
      category: 'USER_MANAGEMENT',
      actor: req.user,
      action,
      targetId: target.id,
      details:
        String(note).trim() ||
        (approved
          ? `Administrator ${req.user.name} verified and approved community member ${target.email}.`
          : `Administrator ${req.user.name} marked community verification for ${target.email} as rejected.`),
    });

    await prisma.notification.create({
      data: {
        userId: target.id,
        title: approved
          ? 'Community Account Approved — Sighting Reporting Unlocked!'
          : 'Community Verification Update',
        message: approved
          ? 'An Administrator verified your community profile. You can now submit sighting reports and drop map locations for approved missing-person alerts.'
          : String(note).trim() ||
            'Your community verification was not approved by the Administrator yet. You can continue viewing active alerts.',
      },
    });

    const verificationMap = await getVerificationMapForUsers([target]);
    return res.json({
      user: serializeUser(target, verificationMap.get(target.id)),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        error: 'You cannot suspend your own active admin account.',
      });
    }

    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { status: nextStatus },
    });

    await writeAudit({
      category: 'USER_MANAGEMENT',
      actor: req.user,
      action: nextStatus === 'Suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      targetId: target.id,
      details: `Account ${target.email} set to ${nextStatus}.`,
    });

    return res.json({ user: serializeUser(updated) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/audit-logs
 */
router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return res.json({
      logs: logs.map((l) => ({
        id: l.auditCode,
        category: l.category,
        actorId: l.actorId,
        actorName: l.actorName,
        actorRole: l.actorRole,
        action: l.action,
        targetId: l.targetId,
        details: l.details,
        createdAt: l.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
