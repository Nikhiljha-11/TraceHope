import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  FilePlus2,
  FolderOpen,
  MapPin,
  Shield,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { FAMILY_NAV_ITEMS } from './familyNav';

/**
 * Family Dashboard (/family/dashboard)
 * Shows only the signed-in family user's own cases, summary counts, and notifications.
 */
export default function FamilyDashboardPage() {
  const { user } = useAuth();
  const { getFamilyCases, getUserNotifications, markNotificationRead } = useCases();

  const myCases = getFamilyCases(user?.id);
  const myNotifications = getUserNotifications(user?.id);
  const unreadCount = myNotifications.filter((n) => !n.read).length;
  const resolvedCases = myCases.filter((c) => c.status === 'Resolved');

  const stats = [
    { label: 'Total Submitted', value: myCases.length, bg: '#FFFFFF' },
    {
      label: 'Active / Approved',
      value: myCases.filter((c) =>
        ['Approved', 'Active', 'Lead Received'].includes(c.status)
      ).length,
      bg: '#E0EDFF',
    },
    {
      label: 'Pending Review',
      value: myCases.filter((c) =>
        ['Submitted', 'Under Review'].includes(c.status)
      ).length,
      bg: '#FFF3BF',
    },
    {
      label: 'Resolved',
      value: myCases.filter((c) => c.status === 'Resolved').length,
      bg: '#D1FAE5',
    },
  ];

  return (
    <PortalLayout
      portalTitle="Family Dashboard"
      subtitle="Track your submitted missing-person reports, approved updates, and notifications."
      navItems={FAMILY_NAV_ITEMS}
      actionButton={
        <Link
          to="/family/report-missing"
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
        >
          <FilePlus2 className="h-4 w-4" />
          Report Missing Person
        </Link>
      }
    >
      {/* Person Found / Resolved Highlight Banner */}
      {resolvedCases.length > 0 && (
        <div
          role="status"
          className="mb-4 flex flex-col justify-between gap-3 rounded-xl border-2 border-[#111111] bg-[#D1FAE5] p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#18C784]" />
            <p className="text-xs leading-relaxed text-[#111111] sm:text-sm">
              <strong>Person Found / Case Resolved:</strong>{' '}
              {resolvedCases.map((c) => `${c.personName} (${c.id})`).join(', ')}{' '}
              {resolvedCases.length === 1 ? 'has' : 'have'} been marked{' '}
              <strong>Resolved</strong>.
            </p>
          </div>
          <Link
            to={`/family/cases/${resolvedCases[0].id}`}
            className="neo-btn shrink-0 rounded-lg bg-white px-3.5 py-1.5 text-center text-xs font-bold text-[#111111]"
          >
            View Case Update
          </Link>
        </div>
      )}

      {/* Privacy & Emergency Reminder */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border-2 border-[#111111] bg-white p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" />
        <p className="text-xs leading-relaxed text-[#374151] sm:text-sm">
          <strong className="text-[#111111]">Important:</strong> TraceHope coordinates
          community awareness and does not replace official police reporting. Your phone
          number, home address, and FIR references are kept strictly private.
        </p>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border-2 border-[#111111] p-4 shadow-[3px_3px_0px_#111111]"
            style={{ backgroundColor: stat.bg }}
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              {stat.label}
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold text-[#111111]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Main Content Split: Recent Cases + Notifications */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Cases */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] lg:col-span-7 sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-gray-200 pb-4">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-extrabold text-[#111111]">
                Your Recent Cases
              </h2>
            </div>
            <Link
              to="/family/cases"
              className="text-xs font-bold text-[#2563EB] hover:underline sm:text-sm"
            >
              View all ({myCases.length})
            </Link>
          </div>

          {myCases.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#4B5563]">
                You have not submitted any missing-person reports yet.
              </p>
              <Link
                to="/family/report-missing"
                className="neo-btn mt-4 inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2 text-sm font-semibold text-[#111111]"
              >
                Submit First Report
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {myCases.slice(0, 3).map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#2563EB]">
                        {item.id}
                      </span>
                      <StatusBadge status={item.status} />
                      {item.isMinor && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[11px] font-bold text-[#111111]">
                          <Shield className="h-3 w-3" />
                          Minor Safeguard
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-display text-base font-extrabold text-[#111111]">
                      {item.personName} (Age {item.age})
                    </h3>

                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4B5563]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {item.city} · {item.approximateArea}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Last seen {item.lastSeenDate}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/family/cases/${item.id}`}
                    className="neo-btn shrink-0 rounded-lg bg-white px-3.5 py-2 text-center text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                  >
                    View Details
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Notifications */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] lg:col-span-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-extrabold text-[#111111]">
                Notifications
              </h2>
            </div>
            {unreadCount > 0 && (
              <span className="rounded-md border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-xs font-bold text-[#111111]">
                {unreadCount} unread
              </span>
            )}
          </div>

          {myNotifications.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#4B5563]">
              No notifications yet. Case updates will appear here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {myNotifications.map((notif) => {
                const isFoundNotif =
                  notif.title.toLowerCase().includes('person found') ||
                  notif.title.toLowerCase().includes('resolved');
                return (
                  <li
                    key={notif.id}
                    className={`rounded-xl border-2 border-[#111111] p-3.5 ${
                      notif.read
                        ? 'bg-[#F5F7FA]'
                        : isFoundNotif
                        ? 'bg-[#D1FAE5]'
                        : 'bg-[#E0EDFF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/family/cases/${notif.caseId}`}
                        className="font-display text-sm font-extrabold text-[#111111] hover:text-[#2563EB]"
                      >
                        {notif.title}
                      </Link>
                      {!notif.read && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(notif.id, user?.id)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#111111] bg-white px-2 py-0.5 text-[11px] font-bold text-[#111111] hover:bg-[#F5F7FA]"
                        >
                          <Check className="h-3 w-3" />
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#374151]">
                      {notif.message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </PortalLayout>
  );
}
