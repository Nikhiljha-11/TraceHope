import 'dotenv/config';
import { prisma } from '../lib/prisma.js';

async function checkDatabase() {
  try {
    await prisma.$connect();
    const [users, cases, sightings, notifications, auditLogs] = await Promise.all([
      prisma.user.count(),
      prisma.missingCase.count(),
      prisma.sighting.count(),
      prisma.notification.count(),
      prisma.auditLog.count(),
    ]);

    console.log('MySQL connection OK:', {
      users,
      cases,
      sightings,
      notifications,
      auditLogs,
    });
  } catch (err) {
    console.error('MySQL connection check failed:', err.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabase();
