import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Calendar,
  Eye,
  FolderOpen,
  Info,
  MapPin,
  Shield,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { POLICE_NAV_ITEMS } from './policeNav';

/**
 * Police Coordination Dashboard (/police/dashboard)
 * Simulated authorized coordinator workspace using fictional demo data only.
 */
export default function PoliceDashboardPage() {
  const { user } = useAuth();
  const { getPoliceCases, getPoliceSightings } = useCases();

  const allCases = getPoliceCases(user);
  const assignedCases = allCases.filter((c) => c.assignedPoliceId === user?.id);
  const pendingVerificationCases = assignedCases.filter(
    (c) => c.forwardedToPolice && !c.policeVerified && c.status !== 'Rejected'
  );
  const sightings = getPoliceSightings(user);
  const activeAssigned = assignedCases.filter((c) =>
    ['Approved', 'Active', 'Lead Received'].includes(c.status)
  );
  const escalatedSightings = sightings.filter(
    (s) => s.status === 'Escalated to Police'
  );

  const stats = [
    { label: 'Assigned Cases', value: assignedCases.length, bg: '#E0EDFF' },
    {
      label: 'Pending FIR Verification',
      value: pendingVerificationCases.length,
      bg: '#FFD21F',
    },
    { label: 'Active / Lead Received', value: activeAssigned.length, bg: '#FFF3BF' },
    { label: 'Escalated Sightings', value: escalatedSightings.length, bg: '#FFFFFF' },
  ];

  return (
    <PortalLayout
      portalTitle="Police Coordination Dashboard (Demo)"
      subtitle="Review assigned cases, inspect escalated sighting leads, maintain confidential notes, and publish approved family updates."
      navItems={POLICE_NAV_ITEMS}
      actionButton={
        <Link
          to="/police/cases"
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
        >
          <FolderOpen className="h-4 w-4" />
          Open Assigned Cases
        </Link>
      }
    >
      {/* Simulated Police Demo Disclaimer */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border-2 border-[#111111] bg-[#E0EDFF] p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
        <p className="text-xs leading-relaxed text-[#111111] sm:text-sm">
          <strong>Simulated Authorized Account (Development Demo):</strong> This
          portal uses simulated test accounts and fictional case data. TraceHope does
          not claim an official police partnership or access to real law enforcement
          databases.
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

      {/* Assigned Cases & Escalated Sighting Leads */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] lg:col-span-7 sm:p-6">
          <div className="flex items-center justify-between border-b border-gray-200 pb-4">
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-5 w-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-extrabold text-[#111111]">
                Assigned Cases
              </h2>
            </div>
            <Link
              to="/police/cases"
              className="text-xs font-bold text-[#2563EB] hover:underline sm:text-sm"
            >
              View all cases ({allCases.length})
            </Link>
          </div>

          {assignedCases.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#4B5563]">
              No cases are currently assigned to your coordinator account.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {assignedCases.map((item) => (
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
                        <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[11px] font-bold">
                          <Shield className="h-3 w-3" />
                          Minor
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
                    to={`/police/cases/${item.id}`}
                    className="neo-btn shrink-0 rounded-lg bg-white px-3.5 py-2 text-center text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                  >
                    Open Case File
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] lg:col-span-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-gray-200 pb-4">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-extrabold text-[#111111]">
                Relevant Sighting Leads
              </h2>
            </div>
            <Link
              to="/police/sightings"
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              Inspect all ({sightings.length})
            </Link>
          </div>

          {sightings.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#4B5563]">
              No sighting leads escalated yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {sightings.slice(0, 4).map((sgt) => (
                <li
                  key={sgt.id}
                  className="rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="text-[#2563EB]">
                      {sgt.id} · Case {sgt.caseId}
                    </span>
                    <span className="rounded border border-[#111111] bg-[#FFF3BF] px-2 py-0.5 text-[10px]">
                      {sgt.status}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-[#111111]">
                    {sgt.city} · {sgt.approximateArea} ({sgt.sightingDate} {sgt.sightingTime})
                  </p>
                  <p className="mt-1 line-clamp-2 text-[#374151]">
                    {sgt.observation}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalLayout>
  );
}
