import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { prisma } from '../lib/prisma.js';
import { caseUpload, PRIVATE_UPLOAD_DIR } from '../lib/upload.js';
import {
  toAdminCaseDto,
  toFamilyCaseDto,
  toPoliceCaseDto,
  toPublicAlertDto,
} from '../lib/serializers.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

const PUBLIC_ALERT_STATUSES = ['Approved', 'Active', 'Lead Received'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const CASE_INCLUDE = {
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
};

export async function findCaseByIdentifier(identifier, include = CASE_INCLUDE) {
  const where = UUID_RE.test(identifier)
    ? { id: identifier }
    : { caseCode: identifier };
  return prisma.missingCase.findUnique({ where, include });
}

function resolvePrivateFile(storagePath) {
  const resolved = path.resolve(PRIVATE_UPLOAD_DIR, path.basename(storagePath));
  if (!resolved.startsWith(PRIVATE_UPLOAD_DIR) || !fs.existsSync(resolved)) {
    return null;
  }
  return resolved;
}

/**
 * POST /api/cases
 * Family submits a missing-person report with FIR reference + required FIR document.
 */
router.post(
  '/',
  requireAuth,
  requireRole('family'),
  caseUpload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'firDocument', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const {
        personName,
        age,
        isVulnerable,
        lastSeenDate,
        city,
        approximateArea,
        areaNote = '',
        description,
        photoAuthorized,
        contactPhone,
        homeAddress,
        firReference,
        policeStation = '',
      } = req.body || {};

      const numericAge = Number(age);
      if (!personName || String(personName).trim().length < 2) {
        return res.status(400).json({ error: 'Person name is required.' });
      }
      if (Number.isNaN(numericAge) || numericAge < 0 || numericAge > 120) {
        return res.status(400).json({ error: 'Age must be between 0 and 120.' });
      }
      if (!lastSeenDate || !city || !approximateArea) {
        return res.status(400).json({
          error: 'Last-seen date, city, and approximate area are required.',
        });
      }
      if (!description || String(description).trim().length < 15) {
        return res.status(400).json({
          error: 'Description must be at least 15 characters.',
        });
      }
      if (!contactPhone || String(contactPhone).trim().length < 7) {
        return res.status(400).json({ error: 'Private contact phone is required.' });
      }
      if (!homeAddress || String(homeAddress).trim().length < 5) {
        return res.status(400).json({ error: 'Private home address is required.' });
      }
      if (!firReference || String(firReference).trim().length < 4) {
        return res.status(400).json({
          error: 'Police FIR / complaint reference number is required.',
        });
      }

      const firFile = req.files?.firDocument?.[0];
      if (!firFile) {
        return res.status(400).json({
          error: 'Police FIR document upload (PDF or image) is required.',
        });
      }

      const photoFile = req.files?.photo?.[0];
      const isMinor = numericAge < 18;
      let caseCode = `TH-${Math.floor(120 + Math.random() * 870)}`;
      while (await prisma.missingCase.findUnique({ where: { caseCode } })) {
        caseCode = `TH-${Math.floor(120 + Math.random() * 870)}`;
      }

      const created = await prisma.missingCase.create({
        data: {
          caseCode,
          familyUserId: req.user.id,
          personName: String(personName).trim(),
          age: numericAge,
          isMinor,
          isVulnerable: isMinor || isVulnerable === 'true' || isVulnerable === true,
          lastSeenDate: String(lastSeenDate),
          city: String(city),
          approximateArea: String(approximateArea),
          areaNote: String(areaNote).trim(),
          description: String(description).trim(),
          photoAuthorized: photoAuthorized === 'true' || photoAuthorized === true,
          status: 'Submitted',
          contactPhone: String(contactPhone).trim(),
          homeAddress: String(homeAddress).trim(),
          firReference: String(firReference).trim(),
          policeStation: String(policeStation).trim(),
          correctionRequests: [],
          documents: {
            create: {
              documentType: 'FIR',
              fileName: firFile.originalname,
              storagePath: firFile.filename,
              mimeType: firFile.mimetype,
              sizeBytes: firFile.size,
            },
          },
          ...(photoFile
            ? {
                photos: {
                  create: {
                    fileName: photoFile.originalname,
                    storagePath: photoFile.filename,
                    mimeType: photoFile.mimetype,
                    sizeBytes: photoFile.size,
                  },
                },
              }
            : {}),
          updates: {
            create: {
              authorRole: 'System',
              message:
                'Report and FIR document submitted privately for Admin check and Police verification.',
            },
          },
        },
        include: CASE_INCLUDE,
      });

      await prisma.notification.create({
        data: {
          userId: req.user.id,
          caseId: created.id,
          title: `Report ${created.caseCode} submitted`,
          message: isMinor
            ? `Case ${created.caseCode} flagged with minor safeguarding priority and queued for Admin check.`
            : `Case ${created.caseCode} received and queued for Admin check and Police verification.`,
        },
      });

      return res.status(201).json({ case: toFamilyCaseDto(created) });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/cases/my-cases
 * Family sees ONLY their own submitted cases.
 */
router.get('/my-cases', requireAuth, requireRole('family'), async (req, res, next) => {
  try {
    const rows = await prisma.missingCase.findMany({
      where: { familyUserId: req.user.id },
      include: CASE_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ cases: rows.map(toFamilyCaseDto) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/cases/alerts
 * Community & authenticated users see ONLY Police-verified active/approved alerts (sanitized).
 */
router.get('/alerts', requireAuth, async (req, res, next) => {
  try {
    const { city, areas } = req.query;
    const areaList = areas
      ? String(areas)
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
      : [];

    const where = {
      policeVerified: true,
      status: { in: PUBLIC_ALERT_STATUSES },
      ...(city ? { city: String(city) } : {}),
      ...(areaList.length > 0 ? { approximateArea: { in: areaList } } : {}),
    };

    const rows = await prisma.missingCase.findMany({
      where,
      include: { photos: true },
      orderBy: { updatedAt: 'desc' },
    });

    return res.json({ alerts: rows.map(toPublicAlertDto) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/cases/:id
 * Enforces role + ownership isolation.
 */
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found) {
      return res.status(404).json({ error: 'Case not found.' });
    }

    if (req.user.role === 'family') {
      if (found.familyUserId !== req.user.id) {
        return res.status(403).json({ error: 'Forbidden: you can only access your own cases.' });
      }
      return res.json({ case: toFamilyCaseDto(found) });
    }

    if (req.user.role === 'admin') {
      return res.json({ case: toAdminCaseDto(found) });
    }

    if (req.user.role === 'police') {
      return res.json({ case: toPoliceCaseDto(found) });
    }

    // Community users can only view sanitized public fields if Police-verified
    if (!found.policeVerified || !PUBLIC_ALERT_STATUSES.includes(found.status)) {
      return res.status(403).json({ error: 'Alert is not publicly available.' });
    }
    return res.json({ alert: toPublicAlertDto(found) });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/cases/:id
 * Family requests a correction or withdrawal on their own case.
 */
router.patch('/:id', requireAuth, requireRole('family'), async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id);
    if (!found || found.familyUserId !== req.user.id) {
      return res.status(404).json({ error: 'Case not found or access denied.' });
    }

    const { type, reason } = req.body || {};
    if (type !== 'correction' && type !== 'withdrawal') {
      return res.status(400).json({ error: 'Request type must be correction or withdrawal.' });
    }
    if (!reason || String(reason).trim().length < 10) {
      return res.status(400).json({
        error: 'Please provide details (at least 10 characters).',
      });
    }

    const existingReqs = Array.isArray(found.correctionRequests)
      ? found.correctionRequests
      : [];
    const newReq = {
      id: `req-${Date.now()}`,
      type,
      reason: String(reason).trim(),
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
    };

    const updated = await prisma.missingCase.update({
      where: { id: found.id },
      data: {
        correctionRequests: [newReq, ...existingReqs],
      },
      include: CASE_INCLUDE,
    });

    await prisma.notification.create({
      data: {
        userId: req.user.id,
        caseId: found.id,
        title:
          type === 'withdrawal'
            ? `Withdrawal requested for ${found.caseCode}`
            : `Correction requested for ${found.caseCode}`,
        message: 'Your request was logged for administrator review.',
      },
    });

    return res.json({ case: toFamilyCaseDto(updated) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/cases/:id/photo
 * Streams private case photo only to authorized roles or when Police-verified.
 */
router.get('/:id/photo', requireAuth, async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id, { photos: true });
    if (!found || !found.photos?.[0]) {
      return res.status(404).json({ error: 'Photo not found.' });
    }

    const isOwner = req.user.role === 'family' && found.familyUserId === req.user.id;
    const isStaff = req.user.role === 'admin' || req.user.role === 'police';
    const isPublicAlert =
      found.policeVerified &&
      found.photoAuthorized &&
      PUBLIC_ALERT_STATUSES.includes(found.status);

    if (!isOwner && !isStaff && !isPublicAlert) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const filePath = resolvePrivateFile(found.photos[0].storagePath);
    if (!filePath) {
      return res.status(404).json({ error: 'Stored file missing.' });
    }
    return res.sendFile(filePath);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/cases/:id/document
 * Streams private FIR document ONLY to owning Family, Admin, or Police (NEVER Community).
 */
router.get('/:id/document', requireAuth, async (req, res, next) => {
  try {
    const found = await findCaseByIdentifier(req.params.id, { documents: true });
    if (!found || !found.documents?.[0]) {
      return res.status(404).json({ error: 'FIR document not found.' });
    }

    const isOwner = req.user.role === 'family' && found.familyUserId === req.user.id;
    const isAuthorizedReviewer =
      req.user.role === 'admin' || req.user.role === 'police';

    if (!isOwner && !isAuthorizedReviewer) {
      return res.status(403).json({
        error: 'Forbidden: FIR documents are strictly confidential.',
      });
    }

    const filePath = resolvePrivateFile(found.documents[0].storagePath);
    if (!filePath) {
      return res.status(404).json({ error: 'Stored FIR file missing.' });
    }
    return res.sendFile(filePath);
  } catch (err) {
    return next(err);
  }
});

export default router;
