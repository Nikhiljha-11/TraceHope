import express from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * GET /api/notifications
 */
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const rows = await prisma.notification.findMany({
      where: { userId: req.user.id },
      include: { missingCase: { select: { caseCode: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      notifications: rows.map((n) => ({
        id: n.id,
        userId: n.userId,
        caseId: n.missingCase?.caseCode || '',
        title: n.title,
        message: n.message,
        read: n.read,
        createdAt: n.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/notifications/:id/read
 */
router.patch('/:id/read', requireAuth, async (req, res, next) => {
  try {
    const existing = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ error: 'Notification not found.' });
    }

    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: { read: true },
    });
    return res.json({ notification: updated });
  } catch (err) {
    return next(err);
  }
});

export default router;
