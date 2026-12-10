import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_PORTAL_INFO = {
  family: {
    phase: 'Phase 4 — Family Portal',
    description:
      'Protected Family workspace. Here you will submit missing-person reports, upload authorized photos, track statuses, and read approved case updates.',
    upcomingRoutes: [
      '/family/dashboard — Case overview & notifications',
      '/family/report-missing — Submit missing-person report',
      '/family/cases — Track submitted cases',
    ],
  },
  community: {
    phase: 'Phase 5 — Community Portal',
    description:
      'Protected Community workspace. Here you will manage preferred alert areas, browse approved public alerts, and privately submit sighting leads.',
    upcomingRoutes: [
      '/community/dashboard — Area alert summary',
      '/community/alerts — Approved public alerts',
      '/community/report-sighting — Submit sighting report',
      '/community/my-reports — View your submitted sightings',
      '/community/preferences — City & area alert preferences',
    ],
  },
  admin: {
    phase: 'Phase 6 — Admin Portal',
    description:
      'Protected Administrator workspace. Here admins moderate submitted reports and sightings, manage accounts, and inspect audit logs.',
    upcomingRoutes: [
      '/admin/dashboard — Moderation statistics',
      '/admin/cases — Approve, reject, or flag reports',
      '/admin/sightings — Review community sighting leads',
      '/admin/users — Manage user accounts',
      '/admin/audit-logs — Inspect platform audit trail',
    ],
  },
  police: {
    phase: 'Phase 7 — Police Portal (Simulated Demo)',
    description:
      'Protected Police coordination workspace using simulated demo accounts and fictional records. Does not connect to real police databases.',
    upcomingRoutes: [
      '/police/dashboard — Assigned case overview',
      '/police/cases — Review assigned cases & internal notes',
      '/police/sightings — Inspect escalated sighting leads',
    ],
  },
};

/**
 * Clean authenticated portal shell used in Phase 3 to verify role-based
 * route protection before each portal's full screens are built in Phases 4–7.
 */
export default function RoleDashboardShell({ portalRole, pageTitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const info = ROLE_PORTAL_INFO[portalRole];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-[calc(100vh-74px)] bg-[#F5F7FA] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Session header card */}
        <div className="neo-card flex flex-col justify-between gap-4 rounded-2xl bg-white p-6 sm:flex-row sm:items-center sm:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[#111111] bg-[#FFD21F] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                {user?.roleLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#111111] bg-[#D1FAE5] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#18C784]" />
                Authenticated Route Active
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-extrabold text-[#111111]">
              {pageTitle}
            </h1>
            <p className="mt-1 text-sm text-[#4B5563]">
              Signed in as <strong className="text-[#111111]">{user?.name}</strong> ({user?.email})
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="neo-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>

        {/* Portal status & upcoming phase roadmap */}
        <div className="neo-card rounded-2xl bg-white p-6 sm:p-7">
          <span className="inline-block rounded-md border border-[#111111] bg-[#E0EDFF] px-3 py-1 text-xs font-bold text-[#111111]">
            Next up: {info.phase}
          </span>

          <p className="mt-3 text-sm leading-relaxed text-[#374151] sm:text-base">
            {info.description}
          </p>

          <div className="mt-5 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4">
            <h2 className="font-display text-sm font-extrabold text-[#111111]">
              Protected routes configured for this role:
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-[#374151] sm:text-sm">
              {info.upcomingRoutes.map((item) => (
                <li key={item} className="font-mono text-xs sm:text-sm">
                  • {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/"
              className="neo-btn rounded-lg bg-[#4D91F7] px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
            >
              View Public Landing Page
            </Link>
            <Link
              to={portalRole === 'admin' ? '/police/dashboard' : '/admin/dashboard'}
              className="neo-btn rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
            >
              {portalRole === 'admin' ? 'Test Police Route Guard' : 'Test Admin Route Guard'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
