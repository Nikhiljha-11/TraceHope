import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FilePlus2, MapPin, Search, Shield } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { CASE_STATUSES } from '../../data/caseStatuses';
import { FAMILY_NAV_ITEMS } from './familyNav';

/**
 * Family Cases List (/family/cases)
 * Displays only cases submitted by the signed-in family account, with search and status filter.
 */
export default function FamilyCasesPage() {
  const { user } = useAuth();
  const { getFamilyCases } = useCases();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const myCases = getFamilyCases(user?.id);

  const filteredCases = myCases.filter((item) => {
    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter;
    const term = query.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.id.toLowerCase().includes(term) ||
      item.personName.toLowerCase().includes(term) ||
      item.approximateArea.toLowerCase().includes(term) ||
      item.city.toLowerCase().includes(term);
    return matchesStatus && matchesSearch;
  });

  return (
    <PortalLayout
      portalTitle="My Submitted Cases"
      subtitle="Only your own submitted reports are visible here. Private contact and FIR details remain hidden from public alerts."
      navItems={FAMILY_NAV_ITEMS}
      actionButton={
        <Link
          to="/family/report-missing"
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
        >
          <FilePlus2 className="h-4 w-4" />
          New Report
        </Link>
      }
    >
      {/* Search & Status Filter Bar */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border-2 border-[#111111] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by case ID, person name, or area..."
            aria-label="Search your submitted cases"
            className="w-full rounded-lg border-2 border-[#111111] bg-white py-2 pl-9 pr-3 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <div className="sm:w-52">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by case status"
            className="w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium text-[#111111] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {CASE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Cases List */}
      {filteredCases.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#111111] bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#111111]">
            No matching cases found
          </p>
          <p className="mt-1 text-sm text-[#4B5563]">
            Try clearing your search filters or submit a new missing-person report.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredCases.map((item) => (
            <article
              key={item.id}
              className="neo-card flex flex-col justify-between rounded-2xl bg-white p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold tracking-wide text-[#2563EB]">
                    {item.id}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.isMinor && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[11px] font-bold text-[#111111]">
                        <Shield className="h-3 w-3" />
                        Minor Safeguard
                      </span>
                    )}
                    <StatusBadge status={item.status} />
                  </div>
                </div>

                <h2 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
                  {item.personName} <span className="text-sm font-semibold text-[#4B5563]">(Age {item.age})</span>
                </h2>

                <p className="mt-2 line-clamp-2 text-sm text-[#374151]">
                  {item.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#4B5563]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#111111]" />
                    {item.city} · {item.approximateArea}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#111111]" />
                    Last seen {item.lastSeenDate}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-200 pt-4">
                <span className="text-xs text-[#4B5563]">
                  {item.approvedUpdates?.length || 0} approved update(s)
                </span>
                <Link
                  to={`/family/cases/${item.id}`}
                  className="neo-btn rounded-lg bg-[#E0EDFF] px-4 py-2 text-xs font-bold text-[#111111] hover:bg-[#4D91F7]"
                >
                  Open Case Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </PortalLayout>
  );
}
