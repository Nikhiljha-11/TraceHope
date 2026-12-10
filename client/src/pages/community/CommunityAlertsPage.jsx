import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Eye, MapPin, Search, Shield, User } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import ApproximateAreaMap from '../../components/ApproximateAreaMap';
import AuthorizedImage from '../../components/AuthorizedImage';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { DEMO_CITIES } from '../../data/demoAreas';
import { COMMUNITY_NAV_ITEMS } from './communityNav';

/**
 * Approved Public Alerts Feed (/community/alerts)
 * Displays ONLY approved/active alerts with sanitized public fields + approximate Leaflet map.
 */
export default function CommunityAlertsPage() {
  const { user } = useAuth();
  const { getAlertPreferences, getPublicAlerts } = useCases();
  const isWaitingVerification =
    user?.role === 'community' && user?.communityVerified === false;

  const preferences = getAlertPreferences(user?.id);
  const [scope, setScope] = useState(
    preferences.areas.length > 0 ? 'preferred' : 'all'
  );
  const [cityFilter, setCityFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [focusedAlert, setFocusedAlert] = useState(null);

  const rawAlerts =
    scope === 'preferred' && preferences.areas.length > 0
      ? getPublicAlerts(preferences)
      : getPublicAlerts();

  const filteredAlerts = rawAlerts.filter((alert) => {
    const matchesCity = cityFilter === 'All' || alert.city === cityFilter;
    const term = query.trim().toLowerCase();
    const matchesSearch =
      !term ||
      alert.id.toLowerCase().includes(term) ||
      alert.personName.toLowerCase().includes(term) ||
      alert.approximateArea.toLowerCase().includes(term) ||
      alert.city.toLowerCase().includes(term);
    return matchesCity && matchesSearch;
  });

  return (
    <PortalLayout
      portalTitle="Approved Public Alerts"
      subtitle="Only moderator-approved cases appear here. Private family contact details and exact addresses are never shown."
      navItems={COMMUNITY_NAV_ITEMS}
      actionButton={
        <Link
          to="/community/preferences"
          className="neo-btn rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#E0EDFF]"
        >
          Manage Alert Areas
        </Link>
      }
    >
      {/* Scope & Search Controls */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border-2 border-[#111111] bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScope('preferred')}
            disabled={preferences.areas.length === 0}
            className={`cursor-pointer rounded-lg border-2 border-[#111111] px-3.5 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              scope === 'preferred'
                ? 'bg-[#4D91F7] text-[#111111]'
                : 'bg-white text-[#111111] hover:bg-[#F5F7FA]'
            }`}
          >
            My Preferred Areas ({preferences.areas.length})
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
            All Approved Alerts
          </button>
        </div>

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by person name, case ID, or approximate area..."
            aria-label="Search approved alerts"
            className="w-full rounded-lg border-2 border-[#111111] bg-white py-2 pl-9 pr-3 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <div className="lg:w-48">
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter alerts by city"
            className="w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium text-[#111111] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="All">All Cities</option>
            {DEMO_CITIES.map((c) => (
              <option key={c.city} value={c.city}>
                {c.city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Approximate OpenStreetMap Area View */}
      <section className="mb-6 rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111]">
        <h2 className="mb-3 font-display text-base font-extrabold text-[#111111]">
          Approximate Alert Area Map (OpenStreetMap)
        </h2>
        <ApproximateAreaMap
          alerts={filteredAlerts}
          selectedCity={
            cityFilter !== 'All' ? cityFilter : preferences.city
          }
          focusedAlert={focusedAlert}
        />
      </section>

      {/* Alert Cards */}
      {filteredAlerts.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#111111] bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#111111]">
            No approved alerts match your current filters
          </p>
          <p className="mt-1 text-sm text-[#4B5563]">
            Try switching to “All Approved Alerts” or updating your area preferences.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredAlerts.map((alert) => (
            <article
              key={alert.id}
              className="neo-card flex flex-col justify-between rounded-2xl bg-white p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#2563EB]">
                    {alert.id}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {alert.isMinor && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[11px] font-bold text-[#111111]">
                        <Shield className="h-3 w-3" />
                        Minor Safeguard
                      </span>
                    )}
                    <StatusBadge status={alert.status} />
                  </div>
                </div>

                <div className="mt-4 flex gap-4">
                  {alert.photoUrl ? (
                    <AuthorizedImage
                      src={alert.photoUrl}
                      alt={alert.personName}
                      className="h-20 w-20 shrink-0 rounded-xl border-2 border-[#111111] object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#F5F7FA]">
                      <User className="h-7 w-7 text-[#4B5563]" />
                    </div>
                  )}

                  <div>
                    <h3 className="font-display text-xl font-extrabold text-[#111111]">
                      {alert.personName}{' '}
                      <span className="text-sm font-semibold text-[#4B5563]">
                        (Age {alert.age})
                      </span>
                    </h3>

                    <div className="mt-1.5 space-y-1 text-xs font-medium text-[#4B5563]">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#111111]" />
                        {alert.city} · {alert.approximateArea}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#111111]" />
                        Last seen {alert.lastSeenDate}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#374151]">
                  {alert.description}
                </p>
                {alert.areaNote && (
                  <p className="mt-2 text-xs font-medium text-[#4B5563]">
                    Approx. landmark: {alert.areaNote}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setFocusedAlert({ ...alert, _ts: Date.now() });
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#111111] bg-[#F5F7FA] px-3 py-2 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Focus on Map
                </button>
                {isWaitingVerification ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#FFF3BF] px-3 py-2 text-xs font-bold text-[#111111]">
                    <Shield className="h-3.5 w-3.5" />
                    Waiting Admin Approval to Report
                  </span>
                ) : (
                  <Link
                    to={`/community/report-sighting?caseId=${alert.id}`}
                    className="neo-btn inline-flex items-center gap-1.5 rounded-lg bg-[#4D91F7] px-4 py-2 text-xs font-bold text-[#111111] hover:bg-[#66A3FA]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Report Possible Sighting
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </PortalLayout>
  );
}
