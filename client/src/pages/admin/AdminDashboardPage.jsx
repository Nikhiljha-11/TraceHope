import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Eye,
  FileCheck2,
  Flag,
  Shield,
  Users,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { ADMIN_NAV_ITEMS } from './adminNav';

/**
 * Admin Dashboard (/admin/dashboard)
 * Displays moderation queues, case statistics, and recent audit activity.
 */
export default function AdminDashboardPage() {
  const { user, getAllAccounts } = useAuth();
  const { getAllCasesForAdmin, getAllSightingsForAdmin, getAuditLogs } = useCases();

  const allCases = getAllCasesForAdmin(user);
  const allSightings = getAllSightingsForAdmin(user);
  const auditLogs = getAuditLogs(user);
  const accounts = getAllAccounts();

  const pendingCases = allCases.filter((c) =>
    ['Submitted', 'Under Review'].includes(c.status)
  );
  const pendingSightings = allSightings.filter((s) =>
    ['Pending Review', 'Under Review'].includes(s.status)
  );
  const activeAlertsCount = allCases.filter((c) =>
    ['Approved', 'Active', 'Lead Received'].includes(c.status)
  ).length;
  const flaggedCount = allCases.filter((c) => c.flagged).length;

  const stats = [
    { label: 'Total Cases', value: allCases.length, bg: '#FFFFFF' },
    { label: 'Cases Pending Review', value: pendingCases.length, bg: '#FFF3BF' },
    { label: 'Sightings in Queue', value: pendingSightings.length, bg: '#E0EDFF' },
    { label: 'Active Public Alerts', value: activeAlertsCount, bg: '#D1FAE5' },
  ];

  return (
    <PortalLayout
      portalTitle="Administrator Dashboard"
      subtitle="Moderate missing-person reports, inspect private sighting leads, and coordinate with authorized police accounts."
      navItems={ADMIN_NAV_ITEMS}
      actionButton={
        <Link
          to="/admin/cases"
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
        >
          <FileCheck2 className="h-4 w-4" />
          Review Cases ({pendingCases.length})
        </Link>
      }
    >
      {/* Governance Boundary Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border-2 border-[#111111] bg-white p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" />
        <p className="text-xs leading-relaxed text-[#374151] sm:text-sm">
          <strong className="text-[#111111]">Governance Scope:</strong> Platform
          administrators review submitted details for safety and moderation only.
          Administrators cannot claim to officially verify FIRs or act as police
          authorities.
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

      {/* Secondary Operational Strip */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border-2 border-[#111111] bg-white px-4 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#111111]">
            <Flag className="h-4 w-4 text-[#E5484D]" />
            Flagged Reports
          </span>
          <span className="font-display text-lg font-extrabold text-[#111111]">
            {flaggedCount}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border-2 border-[#111111] bg-white px-4 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#111111]">
            <Users className="h-4 w-4 text-[#2563EB]" />
            Platform Accounts
          </span>
          <span className="font-display text-lg font-extrabold text-[#111111]">
            {accounts.length}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border-2 border-[#111111] bg-white px-4 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#111111]">
            <Activity className="h-4 w-4 text-[#18C784]" />
            Audit Log Events
          </span>
          <span className="font-display text-lg font-extrabold text-[#111111]">
            {auditLogs.length}
          </span>
        </div>
      </div>

      {/* Queues & Recent Audit Trail */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] lg:col-span-6 sm:p-6">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <h2 className="font-display text-lg font-extrabold text-[#111111]">
              Cases Needing Review
            </h2>
            <Link
              to="/admin/cases"
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              Open Case Queue
            </Link>
          </div>

          {pendingCases.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#4B5563]">
              All submitted reports have been reviewed.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {pendingCases.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#2563EB]">
                        {item.id}
                      </span>
                      <StatusBadge status={item.status} />
                      {item.isMinor && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[10px] font-bold">
                          <Shield className="h-3 w-3" />
                          Minor
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#111111]">
                      {item.personName} · {item.city} ({item.approximateArea})
                    </p>
                  </div>
                  <Link
                    to="/admin/cases"
                    className="neo-btn shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                  >
                    Inspect
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] lg:col-span-6 sm:p-6">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111111]">
              <Eye className="h-5 w-5 text-[#2563EB]" />
              Recent Audit Logs
            </h2>
            <Link
              to="/admin/audit-logs"
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              View full log
            </Link>
          </div>

          <ul className="mt-4 space-y-2.5">
            {auditLogs.slice(0, 4).map((log) => (
              <li
                key={log.id}
                className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="text-[#2563EB]">{log.action}</span>
                  <span className="text-[#4B5563]">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-1 text-[#111111]">{log.details}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PortalLayout>
  );
}
