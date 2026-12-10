import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  Eye,
  MapPin,
  Settings,
  Shield,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import CommunityWelcomeModal from '../../components/CommunityWelcomeModal';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { COMMUNITY_NAV_ITEMS } from './communityNav';

const WELCOME_STORAGE_KEY = 'tracehope_welcome_community';

/**
 * Community Dashboard (/community/dashboard)
 * Displays location-matched approved alerts, user's sighting stats, and notifications.
 */
export default function CommunityDashboardPage() {
  const { user, refreshCurrentUser } = useAuth();
  const {
    getAlertPreferences,
    getPublicAlerts,
    getCommunitySightings,
    getUserNotifications,
    markNotificationRead,
  } = useCases();

  const [welcomeInfo, setWelcomeInfo] = useState(null);
  const isWaitingVerification =
    user?.role === 'community' && user?.communityVerified === false;

  useEffect(() => {
    refreshCurrentUser?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(WELCOME_STORAGE_KEY);
      if (raw) {
        sessionStorage.removeItem(WELCOME_STORAGE_KEY);
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setWelcomeInfo(parsed);
        }
      }
    } catch {
      // Ignore storage parsing errors
    }
  }, []);

  const preferences = getAlertPreferences(user?.id);
  const matchingAlerts =
    preferences.areas.length > 0 ? getPublicAlerts(preferences) : [];
  const allApprovedAlerts = getPublicAlerts();
  const mySightings = getCommunitySightings(user?.id);
  const myNotifications = getUserNotifications(user?.id);
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const stats = [
    { label: 'Alerts in Your Areas', value: matchingAlerts.length, bg: '#E0EDFF' },
    { label: 'All Approved Alerts', value: allApprovedAlerts.length, bg: '#FFFFFF' },
    { label: 'My Sightings', value: mySightings.length, bg: '#FFF3BF' },
    { label: 'Selected Areas', value: preferences.areas.length, bg: '#D1FAE5' },
  ];

  return (
    <PortalLayout
      portalTitle="Community Dashboard"
      subtitle="Stay informed on approved alerts in your chosen areas and submit possible sightings safely."
      navItems={COMMUNITY_NAV_ITEMS}
      actionButton={
        isWaitingVerification ? (
          <span className="inline-flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#FFF3BF] px-4 py-2.5 text-sm font-bold text-[#111111]">
            <Shield className="h-4 w-4 text-[#111111]" />
            Waiting Admin Approval
          </span>
        ) : (
          <Link
            to="/community/report-sighting"
            className="neo-btn inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
          >
            <Eye className="h-4 w-4" />
            Report Sighting
          </Link>
        )
      }
    >
      {welcomeInfo && (
        <CommunityWelcomeModal
          memberName={welcomeInfo.memberName || user?.name}
          city={welcomeInfo.city}
          area={welcomeInfo.area}
          onClose={() => setWelcomeInfo(null)}
        />
      )}

      {isWaitingVerification && (
        <div
          role="status"
          className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border-2 border-[#111111] bg-[#FFF3BF] p-5 shadow-[4px_4px_0px_#111111] sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-6 w-6 shrink-0 text-[#111111]" />
            <div>
              <p className="font-display text-base font-extrabold text-[#111111]">
                Account Status: Waiting for Administrator Verification
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#374151] sm:text-sm">
                Right now you can browse approved missing-person alerts and update your alert
                preferences. Submitting sighting reports will unlock automatically once an
                Administrator reviews and approves your verification details.
              </p>
            </div>
          </div>
          <Link
            to="/community/alerts"
            className="neo-btn shrink-0 rounded-lg bg-white px-4 py-2 text-center text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
          >
            View Missing Alerts
          </Link>
        </div>
      )}

      {/* Field Safety Reminder */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border-2 border-[#111111] bg-white p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" />
        <p className="text-xs leading-relaxed text-[#374151] sm:text-sm">
          <strong className="text-[#111111]">Safety Guideline:</strong> Never confront,
          follow, or attempt to detain any person based on an alert. Submit observations
          privately for authorized review or contact local emergency services.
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

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Area-Matched Alerts + Preferences Box */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-4">
              <div className="flex items-center gap-2">
                <BellRing className="h-5 w-5 text-[#2563EB]" />
                <h2 className="font-display text-lg font-extrabold text-[#111111]">
                  Alerts Matching Your Areas
                </h2>
              </div>
              <Link
                to="/community/alerts"
                className="text-xs font-bold text-[#2563EB] hover:underline sm:text-sm"
              >
                Explore all alerts ({allApprovedAlerts.length})
              </Link>
            </div>

            {preferences.areas.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-[#4B5563]">
                  You have not selected any preferred alert areas yet.
                </p>
                <Link
                  to="/community/preferences"
                  className="neo-btn mt-4 inline-flex items-center gap-2 rounded-lg bg-[#E0EDFF] px-4 py-2 text-xs font-bold text-[#111111]"
                >
                  <Settings className="h-4 w-4" />
                  Select Alert Areas
                </Link>
              </div>
            ) : matchingAlerts.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#4B5563]">
                No active approved alerts in {preferences.city} ({preferences.areas.join(', ')}) right now.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {matchingAlerts.map((alert) => (
                  <article
                    key={alert.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#2563EB]">
                          {alert.id}
                        </span>
                        <StatusBadge status={alert.status} />
                        {alert.isMinor && (
                          <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[11px] font-bold text-[#111111]">
                            <Shield className="h-3 w-3" />
                            Minor Safeguard
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-extrabold text-[#111111]">
                        {alert.personName} (Age {alert.age})
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#4B5563]">
                        <MapPin className="h-3.5 w-3.5" />
                        {alert.city} · {alert.approximateArea}
                      </p>
                    </div>

                    <Link
                      to={`/community/report-sighting?caseId=${alert.id}`}
                      className="neo-btn shrink-0 rounded-lg bg-white px-3.5 py-2 text-center text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                    >
                      Report Sighting
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Current Alert Preferences Summary */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-[#111111]">
                  Your Selected Alert Areas ({preferences.city})
                </h2>
                <p className="mt-1 text-xs text-[#4B5563]">
                  Manually selected — no GPS or background location tracking is used.
                </p>
              </div>
              <Link
                to="/community/preferences"
                className="neo-btn shrink-0 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#111111] hover:bg-[#F5F7FA]"
              >
                Edit Areas
              </Link>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {preferences.areas.length > 0 ? (
                preferences.areas.map((area) => (
                  <span
                    key={area}
                    className="rounded-lg border border-[#111111] bg-[#E0EDFF] px-3 py-1 text-xs font-bold text-[#111111]"
                  >
                    {area}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#4B5563]">No areas chosen yet.</span>
              )}
            </div>
          </section>
        </div>

        {/* Right: Community Notifications */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] lg:col-span-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-extrabold text-[#111111]">
                Submission Updates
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
              No notifications yet. Updates about your sightings will appear here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {myNotifications.map((notif) => (
                <li
                  key={notif.id}
                  className={`rounded-xl border-2 border-[#111111] p-3.5 ${
                    notif.read ? 'bg-[#F5F7FA]' : 'bg-[#E0EDFF]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-display text-sm font-extrabold text-[#111111]">
                      {notif.title}
                    </p>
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
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalLayout>
  );
}
