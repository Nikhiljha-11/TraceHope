import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { prisma } from '../lib/prisma.js';
import { PRIVATE_UPLOAD_DIR, sightingUpload } from '../lib/upload.js';
import { toSightingDto } from '../lib/serializers.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { findCaseByIdentifier } from './caseRoutes.js';

const router = express.Router();
const PUBLIC_ALERT_STATUSES = ['Approved', 'Active', 'Lead Received'];

const SIGHTING_INCLUDE = {
  missingCase: { select: { id: true, caseCode: true, personName: true } },
  reporter: { select: { id: true, name: true } },
  photos: true,
};

/**
 * POST /api/sightings
 * Saves a private community sighting for a Police-verified active alert.
 */
router.post(
  '/',
  requireAuth,
  requireRole('community'),
  sightingUpload.single('photo'),
  async (req, res, next) => {
    try {
      if (req.user.communityVerified === false) {
        return res.status(403).json({
          error:
            'Your community account is waiting for Administrator verification. You can view active missing-person alerts while your profile is under review.',
        });
      }

      const {
        caseId,
        sightingDate,
        sightingTime,
        city,
        approximateArea,
        landmarkNote = '',
        observation,
      } = req.body || {};

      if (!caseId || !sightingDate || !sightingTime || !city || !approximateArea) {
        return res.status(400).json({
          error: 'Case, date, time, city, and approximate area are required.',
        });
      }

      if (!observation || String(observation).trim().length < 15) {
        return res.status(400).json({
          error: 'Observation must be at least 15 characters.',
        });
      }

      const relatedCase = await findCaseByIdentifier(String(caseId));
      if (
        !relatedCase ||
        !relatedCase.policeVerified ||
        !PUBLIC_ALERT_STATUSES.includes(relatedCase.status)
      ) {
        return res.status(400).json({
          error: 'Sightings can only be submitted for Police-verified active alerts.',
        });
      }

      let sightingCode = `SGT-${Math.floor(310 + Math.random() * 680)}`;
      while (await prisma.sighting.findUnique({ where: { sightingCode } })) {
        sightingCode = `SGT-${Math.floor(310 + Math.random() * 680)}`;
      }

      const created = await prisma.sighting.create({
        data: {
          sightingCode,
          caseId: relatedCase.id,
          reporterUserId: req.user.id,
          sightingDate: String(sightingDate),
          sightingTime: String(sightingTime),
          city: String(city),
          approximateArea: String(approximateArea),
          landmarkNote: String(landmarkNote).trim(),
          observation: String(observation).trim(),
          status: 'Pending Review',
          ...(req.file
            ? {
                photos: {
                  create: {
                    fileName: req.file.originalname,
                    storagePath: req.file.filename,
                    mimeType: req.file.mimetype,
                    sizeBytes: req.file.size,
                  },
                },
              }
            : {}),
        },
        include: SIGHTING_INCLUDE,
      });

      await prisma.notification.create({
        data: {
          userId: req.user.id,
          caseId: relatedCase.id,
          title: `Sighting ${created.sightingCode} sent to review queue`,
          message: `Your sighting report for ${relatedCase.caseCode} was saved privately for authorized moderation.`,
        },
      });

      return res.status(201).json({
        sighting: toSightingDto(created, { includeReporter: true }),
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/sightings/my-reports
 * Community member sees ONLY their own submitted sightings.
 */
router.get(
  '/my-reports',
  requireAuth,
  requireRole('community'),
  async (req, res, next) => {
    try {
      const rows = await prisma.sighting.findMany({
        where: { reporterUserId: req.user.id },
        include: SIGHTING_INCLUDE,
        orderBy: { createdAt: 'desc' },
      });
      return res.json({
        sightings: rows.map((row) => toSightingDto(row, { includeReporter: false })),
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/sightings/preferences & PUT /api/sightings/preferences
 * Manual location-based alert preferences (no GPS tracking).
 */
router.get(
  '/preferences',
  requireAuth,
  requireRole('community'),
  async (req, res, next) => {
    try {
      const pref = await prisma.alertPreference.findUnique({
        where: { userId: req.user.id },
      });
      return res.json({
        preferences: pref
          ? {
              ...pref,
              areas: Array.isArray(pref.areas) ? pref.areas : [],
            }
          : { city: 'Indore', areas: [], updatedAt: null },
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  '/preferences',
  requireAuth,
  requireRole('community'),
  async (req, res, next) => {
    try {
      if (req.user.communityVerified === false) {
        return res.status(403).json({
          error:
            'Your community account is waiting for Administrator verification. You can view active missing-person alerts while your profile is under review.',
        });
      }

      const { city, areas } = req.body || {};
      if (!city || !Array.isArray(areas) || areas.length === 0) {
        return res.status(400).json({
          error: 'Please select a city and at least one approximate area.',
        });
      }

      const saved = await prisma.alertPreference.upsert({
        where: { userId: req.user.id },
        create: { userId: req.user.id, city: String(city), areas },
        update: { city: String(city), areas },
      });

      return res.json({ preferences: saved });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/sightings/:id/photo
 */
router.get('/:id/photo', requireAuth, async (req, res, next) => {
  try {
    const found = await prisma.sighting.findUnique({
      where: { sightingCode: req.params.id },
      include: { photos: true },
    });
    if (!found || !found.photos?.[0]) {
      return res.status(404).json({ error: 'Sighting photo not found.' });
    }

    const isReporter =
      req.user.role === 'community' && found.reporterUserId === req.user.id;
    const isStaff = req.user.role === 'admin' || req.user.role === 'police';
    if (!isReporter && !isStaff) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const filePath = path.resolve(
      PRIVATE_UPLOAD_DIR,
      path.basename(found.photos[0].storagePath)
    );
    if (!filePath.startsWith(PRIVATE_UPLOAD_DIR) || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Stored file missing.' });
    }
    return res.sendFile(filePath);
  } catch (err) {
    return next(err);
  }
});

export default router;
