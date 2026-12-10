import { useState } from 'react';
import { Activity, Search } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { ADMIN_NAV_ITEMS } from './adminNav';

const CATEGORIES = [
  'All',
  'CASE_REVIEW',
  'SIGHTING_REVIEW',
  'POLICE_COORDINATION',
  'USER_MANAGEMENT',
];

/**
 * Admin Audit Logs (/admin/audit-logs)
 * Chronological accountability log of moderation and coordination actions.
 */
export default function AdminAuditLogsPage() {
  const { user } = useAuth();
  const { getAuditLogs } = useCases();

  const logs = getAuditLogs(user);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = logs.filter((entry) => {
    const matchesCat = category === 'All' || entry.category === category;
    const term = query.trim().toLowerCase();
    const matchesSearch =
      !term ||
      entry.targetId.toLowerCase().includes(term) ||
      entry.action.toLowerCase().includes(term) ||
      entry.details.toLowerCase().includes(term) ||
      entry.actorName.toLowerCase().includes(term);
    return matchesCat && matchesSearch;
  });

  return (
    <PortalLayout
      portalTitle="Platform Audit Logs"
      subtitle="Traceable record of report moderation, sighting escalations, coordinator assignments, and account updates."
      navItems={ADMIN_NAV_ITEMS}
    >
      {/* Filter Bar */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border-2 border-[#111111] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by target ID, actor, or action details..."
            aria-label="Search audit logs"
            className="w-full rounded-lg border-2 border-[#111111] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter audit logs by category"
          className="rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Audit Entries */}
      <div className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] sm:p-6">
        <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
          <Activity className="h-5 w-5 text-[#2563EB]" />
          <h2 className="font-display text-lg font-extrabold text-[#111111]">
            Audit Events ({filtered.length})
          </h2>
        </div>

        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#4B5563]">
            No matching audit log events.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {filtered.map((log) => (
              <li
                key={log.id}
                className="rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[#111111] bg-[#E0EDFF] px-2 py-0.5 text-[11px] font-bold text-[#111111]">
                      {log.category}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#2563EB]">
                      {log.action}
                    </span>
                    <span className="text-xs font-bold text-[#111111]">
                      Target: {log.targetId}
                    </span>
                  </div>
                  <span className="text-xs text-[#4B5563]">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#111111]">{log.details}</p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  Actor: {log.actorName} ({log.actorRole}) · Log ID: {log.id}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PortalLayout>
  );
}
