import { useState } from 'react';
import { AlertCircle, CheckCircle2, MapPin, Users } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { DEMO_CITIES } from '../../data/demoAreas';
import { ADMIN_NAV_ITEMS } from './adminNav';

/**
 * Admin Users & Alert Areas Management (/admin/users)
 */
export default function AdminUsersPage() {
  const { user, getAllAccounts, toggleUserSuspension, verifyCommunityMember } = useAuth();
  const { getPublicAlerts, recordAuditLog } = useCases();

  const accounts = getAllAccounts();
  const publicAlerts = getPublicAlerts();
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const handleVerifyCommunity = async (account, decision) => {
    setFeedback({ type: '', text: '' });
    const result = await verifyCommunityMember(account.id, decision, user);
    if (!result.ok) {
      setFeedback({ type: 'error', text: result.error });
      return;
    }

    recordAuditLog({
      category: 'USER_MANAGEMENT',
      actor: user,
      action:
        decision === 'approve'
          ? 'COMMUNITY_VERIFICATION_APPROVED'
          : 'COMMUNITY_VERIFICATION_REJECTED',
      targetId: account.id,
      details: `${account.name} (${account.email}) verification ${
        decision === 'approve' ? 'approved' : 'rejected'
      } by Admin.`,
    });

    setFeedback({
      type: 'success',
      text:
        decision === 'approve'
          ? `${account.name} is now verified and can submit sighting reports.`
          : `${account.name} remains restricted from submitting sightings (${result.user?.verificationStatus || 'Rejected'}).`,
    });
  };

  const handleToggleStatus = async (account) => {
    setFeedback({ type: '', text: '' });
    const result = await toggleUserSuspension(account.id, user);
    if (!result.ok) {
      setFeedback({ type: 'error', text: result.error });
      return;
    }

    recordAuditLog({
      category: 'USER_MANAGEMENT',
      actor: user,
      action:
        result.newStatus === 'Suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      targetId: account.id,
      details: `Account ${account.email} (${account.roleLabel}) set to ${result.newStatus}.`,
    });

    setFeedback({
      type: 'success',
      text: `${account.name} (${account.email}) is now ${result.newStatus}.`,
    });
  };

  return (
    <PortalLayout
      portalTitle="User Accounts & Alert Areas"
      subtitle="Manage user access status and review configured city/area alert zones."
      navItems={ADMIN_NAV_ITEMS}
    >
      {feedback.text && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mb-5 flex items-center gap-2 rounded-xl border-2 border-[#111111] p-3.5 text-sm font-medium ${
            feedback.type === 'error' ? 'bg-[#FEE2E2]' : 'bg-[#D1FAE5]'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#E5484D]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#18C784]" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* User Accounts Table/Cards */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111] lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
            <Users className="h-5 w-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-extrabold text-[#111111]">
              Registered &amp; Demo Accounts ({accounts.length})
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {accounts.map((account) => {
              const isSelf = account.id === user?.id;
              const isSuspended = account.status === 'Suspended';
              const isCommunity = account.role === 'community';
              const isPendingVerify =
                isCommunity && account.communityVerified === false;
              const verifyLabel =
                account.verificationStatus === 'Pending Verification'
                  ? 'Waiting Approval'
                  : account.verificationStatus === 'Rejected'
                  ? 'Rejected'
                  : 'Verified';

              return (
                <div
                  key={account.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-extrabold text-[#111111]">
                        {account.name}
                      </span>
                      <span className="rounded border border-[#111111] bg-[#E0EDFF] px-2 py-0.5 text-[11px] font-bold">
                        {account.roleLabel}
                      </span>
                      <span className="rounded border border-[#111111] bg-white px-2 py-0.5 text-[11px] font-semibold">
                        {account.accountOrigin}
                      </span>
                      {isCommunity && (
                        <span
                          className={`rounded border border-[#111111] px-2 py-0.5 text-[11px] font-bold ${
                            isPendingVerify
                              ? account.verificationStatus === 'Rejected'
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : 'bg-[#FFF3BF] text-[#111111]'
                              : 'bg-[#D1FAE5] text-[#111111]'
                          }`}
                        >
                          {verifyLabel}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#4B5563]">{account.email}</p>
                    {account.verificationSummary && (
                      <p className="mt-1 text-[11px] font-semibold text-[#2563EB]">
                        {account.verificationSummary}
                      </p>
                    )}
                    {!account.verificationSummary && account.communityProfile && (
                      <p className="mt-1 text-[11px] font-semibold text-[#2563EB]">
                        Area: {account.communityProfile.city} (
                        {account.communityProfile.primaryArea}) ·{' '}
                        {account.communityProfile.affiliation} · ID:{' '}
                        {account.communityProfile.idType} ({account.communityProfile.idReference})
                      </p>
                    )}
                    {!account.verificationSummary && account.familyProfile && (
                      <p className="mt-1 text-[11px] font-semibold text-[#2563EB]">
                        Area: {account.familyProfile.city} (
                        {account.familyProfile.primaryArea}) ·{' '}
                        {account.familyProfile.relationship} · ID:{' '}
                        {account.familyProfile.idType} ({account.familyProfile.idReference})
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isCommunity && isPendingVerify && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleVerifyCommunity(account, 'approve')}
                          className="neo-btn cursor-pointer rounded-lg bg-[#18C784] px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#22d892]"
                        >
                          Approve Member
                        </button>
                        {account.verificationStatus !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyCommunity(account, 'reject')}
                            className="neo-btn cursor-pointer rounded-lg bg-[#FEE2E2] px-3 py-1.5 text-xs font-bold text-[#991B1B] hover:bg-[#fecaca]"
                          >
                            Reject
                          </button>
                        )}
                      </>
                    )}

                    <span
                      className={`rounded-md border border-[#111111] px-2.5 py-1 text-xs font-bold ${
                        isSuspended
                          ? 'bg-[#FEE2E2] text-[#991B1B]'
                          : 'bg-[#D1FAE5] text-[#111111]'
                      }`}
                    >
                      {account.status}
                    </span>

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => handleToggleStatus(account)}
                      className="neo-btn cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSelf
                        ? 'Current Admin'
                        : isSuspended
                        ? 'Activate'
                        : 'Suspend'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Configured Alert Areas Overview */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111] lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
            <MapPin className="h-5 w-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-extrabold text-[#111111]">
              Configured Alert Areas
            </h2>
          </div>

          <p className="mt-2 text-xs text-[#4B5563]">
            Manually configured approximate zones used for community alert matching.
          </p>

          <div className="mt-4 space-y-4">
            {DEMO_CITIES.map((cityObj) => (
              <div
                key={cityObj.city}
                className="rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4"
              >
                <h3 className="font-display text-sm font-extrabold text-[#111111]">
                  {cityObj.city}
                </h3>
                <ul className="mt-2.5 space-y-1.5">
                  {cityObj.areas.map((area) => {
                    const activeCount = publicAlerts.filter(
                      (a) => a.city === cityObj.city && a.approximateArea === area
                    ).length;
                    return (
                      <li
                        key={area}
                        className="flex items-center justify-between text-xs font-medium text-[#374151]"
                      >
                        <span>{area}</span>
                        <span className="rounded border border-[#111111] bg-white px-2 py-0.5 text-[11px] font-bold text-[#111111]">
                          {activeCount} active
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PortalLayout>
  );
}
