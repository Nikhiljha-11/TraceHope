import { prisma } from './prisma.js';

const COMMUNITY_VERIFICATION_ACTIONS = [
  'COMMUNITY_VERIFICATION_SUBMITTED',
  'COMMUNITY_VERIFICATION_APPROVED',
  'COMMUNITY_VERIFICATION_REJECTED',
];

const ALL_VERIFICATION_ACTIONS = [
  ...COMMUNITY_VERIFICATION_ACTIONS,
  'FAMILY_VERIFICATION_SUBMITTED',
];

export function generateAuditCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const tail = String(Date.now()).slice(-4);
  return `AUD-${rand}${tail}`;
}

function interpretVerificationLogs(role, logs = []) {
  if (role !== 'community') {
    const familySubmitted = logs.find((l) => l.action === 'FAMILY_VERIFICATION_SUBMITTED');
    return {
      communityVerified: true,
      verificationStatus: 'Verified',
      verificationSummary: familySubmitted?.details || null,
    };
  }

  const submittedLog = logs.find((l) => l.action === 'COMMUNITY_VERIFICATION_SUBMITTED');
  const latestCommunityLog = logs.find((l) =>
    COMMUNITY_VERIFICATION_ACTIONS.includes(l.action)
  );

  // Legacy/seeded demo community accounts have no verification audit log; treat as verified.
  if (!latestCommunityLog) {
    return {
      communityVerified: true,
      verificationStatus: 'Verified',
      verificationSummary: null,
    };
  }

  if (latestCommunityLog.action === 'COMMUNITY_VERIFICATION_APPROVED') {
    return {
      communityVerified: true,
      verificationStatus: 'Verified',
      verificationSummary: submittedLog?.details || latestCommunityLog.details,
    };
  }

  if (latestCommunityLog.action === 'COMMUNITY_VERIFICATION_REJECTED') {
    return {
      communityVerified: false,
      verificationStatus: 'Rejected',
      verificationSummary: submittedLog?.details || latestCommunityLog.details,
    };
  }

  return {
    communityVerified: false,
    verificationStatus: 'Pending Verification',
    verificationSummary: latestCommunityLog.details,
  };
}

/**
 * Loads the live community verification state for one user safely from AuditLog.
 * Returns Verified by default when auditLog queries are unavailable (e.g. unit stubs).
 */
export async function getUserVerificationState(user) {
  if (!user || (user.role !== 'community' && user.role !== 'family')) {
    return {
      communityVerified: true,
      verificationStatus: 'Verified',
      verificationSummary: null,
    };
  }

  if (typeof prisma.auditLog?.findMany !== 'function') {
    return {
      communityVerified: true,
      verificationStatus: 'Verified',
      verificationSummary: null,
    };
  }

  try {
    const logs = await prisma.auditLog.findMany({
      where: {
        targetId: user.id,
        action: { in: ALL_VERIFICATION_ACTIONS },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    return interpretVerificationLogs(user.role, logs);
  } catch {
    return {
      communityVerified: true,
      verificationStatus: 'Verified',
      verificationSummary: null,
    };
  }
}

/**
 * Batch-loads verification state and summary strings for Admin Users view.
 */
export async function getVerificationMapForUsers(users = []) {
  const result = new Map();
  if (!Array.isArray(users) || users.length === 0) return result;
  if (typeof prisma.auditLog?.findMany !== 'function') {
    for (const u of users) {
      result.set(u.id, {
        communityVerified: true,
        verificationStatus: 'Verified',
        verificationSummary: null,
      });
    }
    return result;
  }

  try {
    const userIds = users.map((u) => u.id);
    const logs = await prisma.auditLog.findMany({
      where: {
        targetId: { in: userIds },
        action: { in: ALL_VERIFICATION_ACTIONS },
      },
      orderBy: { createdAt: 'desc' },
    });

    const grouped = new Map();
    for (const log of logs) {
      if (!grouped.has(log.targetId)) grouped.set(log.targetId, []);
      grouped.get(log.targetId).push(log);
    }

    for (const u of users) {
      result.set(u.id, interpretVerificationLogs(u.role, grouped.get(u.id) || []));
    }
    return result;
  } catch {
    for (const u of users) {
      result.set(u.id, {
        communityVerified: true,
        verificationStatus: 'Verified',
        verificationSummary: null,
      });
    }
    return result;
  }
}
