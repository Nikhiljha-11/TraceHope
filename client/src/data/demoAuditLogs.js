/**
 * Initial fictional audit log records for Phase 6 (Admin Portal).
 * Tracks moderation, sighting review, police coordination, and user account actions.
 */
export const INITIAL_AUDIT_LOGS = [
  {
    id: 'AUD-1001',
    category: 'CASE_REVIEW',
    actorId: 'demo-admin-01',
    actorName: 'Ananya Verma',
    actorRole: 'admin',
    action: 'CASE_APPROVED_AND_PUBLISHED',
    targetId: 'TH-104',
    details: 'Approved case TH-104 for Northside District area alerts after reference check.',
    createdAt: '2026-12-01T12:00:00.000Z',
  },
  {
    id: 'AUD-1002',
    category: 'POLICE_COORDINATION',
    actorId: 'demo-admin-01',
    actorName: 'Ananya Verma',
    actorRole: 'admin',
    action: 'POLICE_COORDINATOR_ASSIGNED',
    targetId: 'TH-104',
    details: 'Assigned simulated coordinator Inspector Vikram Rao (Simulated) to case TH-104.',
    createdAt: '2026-12-01T12:05:00.000Z',
  },
  {
    id: 'AUD-1003',
    category: 'SIGHTING_REVIEW',
    actorId: 'demo-admin-01',
    actorName: 'Ananya Verma',
    actorRole: 'admin',
    action: 'SIGHTING_ESCALATED',
    targetId: 'SGT-301',
    details: 'Reviewed sighting SGT-301 for case TH-104 and escalated privately to assigned coordinator.',
    createdAt: '2026-12-03T18:10:00.000Z',
  },
  {
    id: 'AUD-1004',
    category: 'CASE_REVIEW',
    actorId: 'demo-admin-01',
    actorName: 'Ananya Verma',
    actorRole: 'admin',
    action: 'CASE_MOVED_UNDER_REVIEW',
    targetId: 'TH-112',
    details: 'Moved newly submitted case TH-112 to Under Review moderation queue.',
    createdAt: '2026-12-04T09:10:00.000Z',
  },
];
