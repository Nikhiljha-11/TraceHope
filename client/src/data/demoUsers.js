/**
 * Simulated demo accounts for Phase 3 testing (Development Only).
 * In Phase 8, authentication is handled by the Express + MySQL backend when running.
 *
 * Note: Police and Admin accounts are simulated test accounts only and do not
 * connect to any real police database or official agency system.
 */
export const DEMO_USERS = [
  {
    id: 'demo-family-01',
    name: 'Priya Sharma',
    email: 'family@tracehope.demo',
    password: 'DemoPassword123!',
    role: 'family',
    roleLabel: 'Family Member',
    badgeNote: 'Submit and track own missing-person reports',
  },
  {
    id: 'demo-community-01',
    name: 'Rohan Mehta',
    email: 'community@tracehope.demo',
    password: 'DemoPassword123!',
    role: 'community',
    roleLabel: 'Community Member',
    badgeNote: 'Manage area alerts and submit sightings',
  },
  {
    id: 'demo-admin-01',
    name: 'Ananya Verma',
    email: 'admin@tracehope.demo',
    password: 'DemoPassword123!',
    role: 'admin',
    roleLabel: 'Platform Admin',
    badgeNote: 'Moderate reports, sightings, users, and audit logs',
  },
  {
    id: 'demo-police-01',
    name: 'Inspector Vikram Rao (Simulated)',
    email: 'police@tracehope.demo',
    password: 'DemoPassword123!',
    role: 'police',
    roleLabel: 'Police Personnel (Demo)',
    badgeNote: 'Simulated authorized account for case coordination',
  },
];

export const ROLE_DASHBOARD_PATHS = {
  family: '/family/dashboard',
  community: '/community/dashboard',
  admin: '/admin/dashboard',
  police: '/police/dashboard',
};

export function getDashboardPath(role) {
  return ROLE_DASHBOARD_PATHS[role] || '/';
}
