import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Search, Shield, UserCheck } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { CASE_STATUSES } from '../../data/caseStatuses';
import { POLICE_NAV_ITEMS } from './policeNav';

/**
 * Police Cases Directory (/police/cases)
 * Allows viewing assigned cases as well as reviewing other relevant cases.
 */
export default function PoliceCasesPage() {
  const { user } = useAuth();
  const { getPoliceCases } = useCases();

  const allCases = getPoliceCases(user);
  const [scope, setScope] = useState('assigned');
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = allCases.filter((item) => {
    const matchesScope =
      scope === 'all' || item.assignedPoliceId === user?.id;
    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter;
    const term = query.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.id.toLowerCase().includes(term) ||
      item.personName.toLowerCase().includes(term) ||
      item.city.toLowerCase().includes(term) ||
      item.approximateArea.toLowerCase().includes(term);
    return matchesScope && matchesStatus && matchesSearch;
  });

  return (
    <PortalLayout
      portalTitle="Case Files & Coordination (Demo)"
      subtitle="Inspect assigned cases, private family/FIR references, internal notes, and escalated sightings."
      navItems={POLICE_NAV_ITEMS}
    >
      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border-2 border-[#111111] bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScope('assigned')}
            className={`cursor-pointer rounded-lg border-2 border-[#111111] px-3.5 py-2 text-xs font-bold transition-colors ${
              scope === 'assigned'
                ? 'bg-[#4D91F7] text-[#111111]'
                : 'bg-white text-[#111111] hover:bg-[#F5F7FA]'
            }`}
          >
            Assigned to Me
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`cursor-pointer rounded-lg border-2 border-[#111111] px-3.5 py-2 text-xs font-bold transition-colors ${
              scope === 'all'
                ? 'bg-[#4D91F7] text-[#111111]'
                : 'bg-white text-[#111111] hover:bg-[#F5F7FA]'
            }`}
          >
            All Platform Reports
          </button>
        </div>

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by case ID, name, city, or area..."
            aria-label="Search police cases"
            className="w-full rounded-lg border-2 border-[#111111] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by case status"
          className="rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#111111] bg-white p-10 text-center text-sm text-[#4B5563]">
          No case files match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="neo-card flex flex-col justify-between rounded-2xl bg-white p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#2563EB]">
                    {item.id}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.forwardedToPolice && !item.policeVerified && item.status !== 'Rejected' && (
                      <span className="rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[11px] font-bold">
                        Needs FIR Verification
                      </span>
                    )}
                    {item.policeVerified && (
                      <span className="rounded border border-[#111111] bg-[#D1FAE5] px-2 py-0.5 text-[11px] font-bold">
                        FIR Verified ✓
                      </span>
                    )}
                    {item.isMinor && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[11px] font-bold">
                        <Shield className="h-3 w-3" />
                        Minor
                      </span>
                    )}
                    <StatusBadge status={item.status} />
                  </div>
                </div>

                <h2 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
                  {item.personName}{' '}
                  <span className="text-sm font-semibold text-[#4B5563]">
                    (Age {item.age})
                  </span>
                </h2>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#4B5563]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#111111]" />
                    {item.city} · {item.approximateArea}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#111111]" />
                    Last seen {item.lastSeenDate}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-[#374151]">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-200 pt-4">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563]">
                  <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                  {item.assignedPoliceName || 'Unassigned'}
                </span>
                <Link
                  to={`/police/cases/${item.id}`}
                  className="neo-btn rounded-lg bg-[#E0EDFF] px-4 py-2 text-xs font-bold text-[#111111] hover:bg-[#4D91F7]"
                >
                  Open Case File
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </PortalLayout>
  );
}
