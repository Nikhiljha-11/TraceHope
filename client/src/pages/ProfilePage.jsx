import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  BellRing,
  Calendar,
  FileText,
  Lock,
  Mail,
  MapPin,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import PortalLayout from '../components/PortalLayout';
import { useAuth } from '../context/AuthContext';
import { useCases } from '../context/CasesContext';
import { getDashboardPath } from '../data/demoUsers';

/**
 * Authenticated Personal Information & Profile Type Page (/profile).
 * Displays profile type, verification status, personal account details, and
 * role-specific workspace shortcuts for all signed-in roles.
 */
export default function ProfilePage() {
  const { user, refreshCurrentUser } = useAuth();
  const { getAlertPreferences, getFamilyCases, getCommunitySightings } = useCases();

  useEffect(() => {
    refreshCurrentUser?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) return null;

  const isDemo = user.email?.endsWith('@tracehope.demo');
  const initials = String(user.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : isDemo
    ? 'Demo Seed Account'
    : 'Current Session';

  const preferences =
    user.role === 'community' ? getAlertPreferences(user.id) : null;
  const myCases = user.role === 'family' ? getFamilyCases(user.id) : [];
  const mySightings =
    user.role === 'community' ? getCommunitySightings(user.id) : [];

  const isCommunityPending =
    user.role === 'community' && user.communityVerified === false;

  const profileObj = user.communityProfile || user.familyProfile || null;

  return (
    <PortalLayout
      portalTitle="My Profile & Account Info"
      subtitle="View your personal account details, profile type, and verification status."
      actionButton={
        <Link
          to={getDashboardPath(user.role)}
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
        >
          Back to {user.roleLabel.split(' ')[0]} Dashboard
        </Link>
      }
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Profile Header Summary */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[#111111] bg-[#FFD21F] font-display text-2xl font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111]">
                {initials || 'TH'}
              </div>
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#111111]">
                  {user.name}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[#111111] bg-[#E0EDFF] px-2.5 py-0.5 text-xs font-extrabold text-[#111111]">
                    Profile Type: {user.roleLabel}
                  </span>
                  <span
                    className={`rounded-md border border-[#111111] px-2.5 py-0.5 text-xs font-bold ${
                      user.status === 'Suspended'
                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                        : 'bg-[#D1FAE5] text-[#111111]'
                    }`}
                  >
                    Account: {user.status || 'Active'}
                  </span>
                  {user.role === 'community' && (
                    <span
                      className={`rounded-md border border-[#111111] px-2.5 py-0.5 text-xs font-bold ${
                        isCommunityPending
                          ? 'bg-[#FFF3BF] text-[#111111]'
                          : 'bg-[#D1FAE5] text-[#111111]'
                      }`}
                    >
                      {user.verificationStatus === 'Rejected'
                        ? 'Verification Rejected'
                        : isCommunityPending
                        ? 'Waiting for Admin Approval'
                        : 'Verified Community Member'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Account Information */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
          <h3 className="flex items-center gap-2 border-b border-gray-200 pb-3 font-display text-lg font-extrabold text-[#111111]">
            <User className="h-5 w-5 text-[#2563EB]" />
            Personal Information
          </h3>

          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
              <dt className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                Full Name
              </dt>
              <dd className="mt-1 text-sm font-bold text-[#111111]">{user.name}</dd>
            </div>

            <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
              <dt className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                <Mail className="h-3.5 w-3.5" />
                Email Address
              </dt>
              <dd className="mt-1 break-all text-sm font-bold text-[#111111]">
                {user.email}
              </dd>
            </div>

            <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
              <dt className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                Profile Type
              </dt>
              <dd className="mt-1 text-sm font-bold text-[#111111]">
                {user.roleLabel}{' '}
                <span className="font-medium text-[#4B5563]">({user.role})</span>
              </dd>
            </div>

            <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
              <dt className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                <Calendar className="h-3.5 w-3.5" />
                Account Type &amp; Created
              </dt>
              <dd className="mt-1 text-sm font-bold text-[#111111]">
                {isDemo ? 'Demo Account' : 'Registered Account'} · {memberSince}
              </dd>
            </div>
          </dl>
        </section>

        {/* Verification Details (when provided on signup) */}
        {(user.verificationSummary || profileObj) && (
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
              <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111111]">
                <ShieldCheck className="h-5 w-5 text-[#18C784]" />
                Submitted Verification &amp; Safety Record
              </h3>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#111111] bg-[#E0EDFF] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                <Lock className="h-3.5 w-3.5" />
                Private to You &amp; Admins
              </span>
            </div>

            {profileObj ? (
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
                  <dt className="text-xs font-bold uppercase text-[#4B5563]">
                    Primary Location
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-[#111111]">
                    {profileObj.city} · {profileObj.primaryArea}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
                  <dt className="text-xs font-bold uppercase text-[#4B5563]">
                    {user.role === 'family' ? 'Relationship' : 'Affiliation'}
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-[#111111]">
                    {profileObj.affiliation || profileObj.relationship}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
                  <dt className="text-xs font-bold uppercase text-[#4B5563]">
                    ID Reference
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-[#111111]">
                    {profileObj.idType} ({profileObj.idReference})
                  </dd>
                </div>
                <div className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5">
                  <dt className="text-xs font-bold uppercase text-[#4B5563]">
                    Contact Number
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-[#111111]">
                    {profileObj.phone}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 rounded-xl border border-[#111111] bg-[#F5F7FA] p-4 text-sm font-medium text-[#111111]">
                {user.verificationSummary}
              </p>
            )}
          </section>
        )}

        {/* Role-Specific Account Capabilities */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
          <h3 className="flex items-center gap-2 border-b border-gray-200 pb-3 font-display text-lg font-extrabold text-[#111111]">
            <Shield className="h-5 w-5 text-[#2563EB]" />
            Role Permissions &amp; Quick Links
          </h3>

          {user.role === 'family' && (
            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="text-sm text-[#374151]">
                <p className="font-bold text-[#111111]">
                  Submitted Missing-Person Cases: {myCases.length}
                </p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  You can submit missing-person reports with FIR references, track review
                  updates, and manage only your own family cases.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/family/cases"
                  className="neo-btn inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  My Cases
                </Link>
                <Link
                  to="/family/report-missing"
                  className="neo-btn inline-flex items-center gap-1.5 rounded-lg bg-[#FFD21F] px-4 py-2 text-xs font-bold text-[#111111]"
                >
                  Report Missing Person
                </Link>
              </div>
            </div>
          )}

          {user.role === 'community' && (
            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="text-sm text-[#374151]">
                <p className="flex items-center gap-1.5 font-bold text-[#111111]">
                  <MapPin className="h-4 w-4 text-[#2563EB]" />
                  Alert Zone: {preferences?.city || 'Indore'} (
                  {preferences?.areas?.length || 0} areas selected) · Sightings submitted:{' '}
                  {mySightings.length}
                </p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  {isCommunityPending
                    ? 'Your profile is waiting for Administrator approval. You can view active alerts now; sighting reporting unlocks after approval.'
                    : 'Your community account is verified. You can view approved alerts and submit private sighting locations.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/community/preferences"
                  className="neo-btn inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  Alert Areas
                </Link>
                <Link
                  to="/community/alerts"
                  className="neo-btn inline-flex items-center gap-1.5 rounded-lg bg-[#FFD21F] px-4 py-2 text-xs font-bold text-[#111111]"
                >
                  Active Alerts
                </Link>
              </div>
            </div>
          )}

          {user.role === 'admin' && (
            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <p className="text-xs leading-relaxed text-[#374151] sm:text-sm">
                Administrator accounts moderate missing-person cases, approve community
                verifications, forward verified FIRs to Police, and inspect audit logs.
              </p>
              <Link
                to="/admin/users"
                className="neo-btn shrink-0 rounded-lg bg-[#FFD21F] px-4 py-2 text-xs font-bold text-[#111111]"
              >
                Manage Users &amp; Approvals
              </Link>
            </div>
          )}

          {user.role === 'police' && (
            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <p className="text-xs leading-relaxed text-[#374151] sm:text-sm">
                Authorized Police Personnel (Demo) accounts verify forwarded FIRs, inspect
                sightings, add confidential investigation notes, and post family-visible updates.
              </p>
              <Link
                to="/police/cases"
                className="neo-btn shrink-0 rounded-lg bg-[#FFD21F] px-4 py-2 text-xs font-bold text-[#111111]"
              >
                Open Assigned Cases
              </Link>
            </div>
          )}
        </section>
      </div>
    </PortalLayout>
  );
}
