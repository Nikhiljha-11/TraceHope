import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Shield,
  User,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import AuthorizedImage from '../../components/AuthorizedImage';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { FAMILY_NAV_ITEMS } from './familyNav';

/**
 * Family Case Detail Page (/family/cases/:id)
 * Strictly verifies ownership (getFamilyCaseById) so families can only view their own cases.
 * Separates public alert preview from private family/FIR fields, shows approved updates,
 * and allows requesting corrections or withdrawal.
 */
export default function FamilyCaseDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { getFamilyCaseById, submitCaseCorrectionOrWithdrawal } = useCases();

  const [requestType, setRequestType] = useState('correction');
  const [reason, setReason] = useState('');
  const [requestError, setRequestError] = useState('');
  const [requestSuccess, setRequestSuccess] = useState('');

  const caseItem = getFamilyCaseById(id, user?.id);

  if (!caseItem) {
    return (
      <PortalLayout
        portalTitle="Case Access Restricted"
        subtitle="Only the family account that submitted a case can view its full details."
        navItems={FAMILY_NAV_ITEMS}
      >
        <div className="mx-auto max-w-lg rounded-2xl border-2 border-[#111111] bg-white p-8 text-center shadow-[4px_4px_0px_#111111]">
          <h2 className="font-display text-xl font-extrabold text-[#111111]">
            Case Not Found or Access Denied
          </h2>
          <p className="mt-2 text-sm text-[#4B5563]">
            This case ID does not exist under your account, or belongs to another family.
          </p>
          <Link
            to="/family/cases"
            className="neo-btn mt-5 inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-5 py-2.5 text-sm font-semibold text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Cases
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setRequestError('');
    setRequestSuccess('');

    const result = await submitCaseCorrectionOrWithdrawal(caseItem.id, user?.id, {
      type: requestType,
      reason,
    });

    if (!result.ok) {
      setRequestError(result.error);
      return;
    }

    setReason('');
    setRequestSuccess(
      requestType === 'withdrawal'
        ? 'Withdrawal request submitted for administrator review.'
        : 'Correction request submitted for administrator review.'
    );
  };

  return (
    <PortalLayout
      portalTitle={`Case ${caseItem.id}: ${caseItem.personName}`}
      subtitle="Track moderation status, view approved updates, or request a correction or withdrawal."
      navItems={FAMILY_NAV_ITEMS}
      actionButton={
        <Link
          to="/family/cases"
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
        >
          <ArrowLeft className="h-4 w-4" />
          All My Cases
        </Link>
      }
    >
      {location.state?.justSubmitted && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-xl border-2 border-[#111111] bg-[#D1FAE5] p-4 text-sm font-medium text-[#111111]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#18C784]" />
          <span>
            Your missing-person report ({caseItem.id}) has been submitted privately and
            queued for administrator review.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Public Preview + Private Info */}
        <div className="space-y-6 lg:col-span-7">
          {/* Public Alert Preview */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={caseItem.status} />
                {caseItem.isMinor && (
                  <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-xs font-bold text-[#111111]">
                    <Shield className="h-3.5 w-3.5" />
                    Minor Safeguard
                  </span>
                )}
              </div>
              <span className="rounded-md border border-[#111111] bg-[#E0EDFF] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                Public Alert Fields
              </span>
            </div>

            <div className="mt-5 flex flex-col gap-5 sm:flex-row">
              {caseItem.photoUrl ? (
                <AuthorizedImage
                  src={caseItem.photoUrl}
                  alt={caseItem.personName}
                  className="h-28 w-28 shrink-0 rounded-xl border-2 border-[#111111] object-cover"
                />
              ) : (
                <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-[#111111] bg-[#F5F7FA] text-center">
                  <User className="h-8 w-8 text-[#4B5563]" />
                  <span className="mt-1 text-[11px] font-semibold text-[#4B5563]">
                    No photo added
                  </span>
                </div>
              )}

              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#111111]">
                  {caseItem.personName}
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-[#4B5563]">
                  Age: {caseItem.age} years
                </p>

                <div className="mt-3 space-y-1.5 text-sm text-[#374151]">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    <span>
                      {caseItem.city} · {caseItem.approximateArea}
                      {caseItem.areaNote ? ` (${caseItem.areaNote})` : ''}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    <span>Last seen on {caseItem.lastSeenDate}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-gray-200 bg-[#F5F7FA] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                Description
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#111111]">
                {caseItem.description}
              </p>
            </div>
          </section>

          {/* Private Family & Reference Info */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111111]">
                <Lock className="h-4 w-4 text-[#2563EB]" />
                Private Family &amp; Reference Information
              </h2>
              <span className="rounded-md border border-[#111111] bg-[#FFD21F] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                Never Shown Publicly
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Family Contact Phone
                </dt>
                <dd className="mt-1 font-medium text-[#111111]">
                  {caseItem.privateInfo?.contactPhone || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Private Home Address
                </dt>
                <dd className="mt-1 font-medium text-[#111111]">
                  {caseItem.privateInfo?.homeAddress || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Police / FIR Reference
                </dt>
                <dd className="mt-1 font-medium text-[#111111]">
                  {caseItem.privateInfo?.firReference || 'Not entered'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Police Station
                </dt>
                <dd className="mt-1 font-medium text-[#111111]">
                  {caseItem.privateInfo?.policeStation || 'Not entered'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Uploaded FIR Document &amp; Verification Status
                </dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium text-[#111111]">
                  <span>
                    {caseItem.privateInfo?.firDocument?.fileName || 'No file attached'}
                  </span>
                  <span className="rounded border border-[#111111] bg-[#E0EDFF] px-2 py-0.5 text-xs font-bold">
                    {caseItem.policeVerificationStatus || 'Not Forwarded'}
                  </span>
                </dd>
              </div>
            </dl>
          </section>

          {/* Verification Pipeline Status */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <h2 className="border-b border-gray-200 pb-3 font-display text-base font-extrabold text-[#111111]">
              Verification &amp; Alert Pipeline
            </h2>
            <ol className="mt-4 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-4">
              <li className="rounded-lg border border-[#111111] bg-[#D1FAE5] p-2.5 font-bold">
                1. FIR Submitted
              </li>
              <li
                className={`rounded-lg border border-[#111111] p-2.5 font-bold ${
                  caseItem.forwardedToPolice ? 'bg-[#D1FAE5]' : 'bg-[#FFF3BF]'
                }`}
              >
                2. Admin Forwarded {caseItem.forwardedToPolice ? '✓' : '(Pending)'}
              </li>
              <li
                className={`rounded-lg border border-[#111111] p-2.5 font-bold ${
                  caseItem.policeVerified
                    ? 'bg-[#D1FAE5]'
                    : caseItem.forwardedToPolice
                    ? 'bg-[#FFF3BF]'
                    : 'bg-[#F5F7FA]'
                }`}
              >
                3. Police Verified {caseItem.policeVerified ? '✓' : '(Pending)'}
              </li>
              <li
                className={`rounded-lg border border-[#111111] p-2.5 font-bold ${
                  caseItem.policeVerified &&
                  ['Approved', 'Active', 'Lead Received'].includes(caseItem.status)
                    ? 'bg-[#E0EDFF]'
                    : 'bg-[#F5F7FA]'
                }`}
              >
                4. Community Alerted
              </li>
            </ol>
          </section>
        </div>

        {/* Right column: Approved Updates + Correction / Withdrawal */}
        <div className="space-y-6 lg:col-span-5">
          {/* Approved Case Updates */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <h2 className="border-b border-gray-200 pb-3 font-display text-lg font-extrabold text-[#111111]">
              Approved Case Updates
            </h2>

            {!caseItem.approvedUpdates || caseItem.approvedUpdates.length === 0 ? (
              <p className="mt-4 text-sm text-[#4B5563]">
                No approved updates published yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {caseItem.approvedUpdates.map((upd) => (
                  <li
                    key={upd.id}
                    className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#2563EB]">
                        {upd.authorRole}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#4B5563]">
                        <Clock className="h-3 w-3" />
                        {new Date(upd.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#111111]">{upd.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Request Correction or Withdrawal */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <h2 className="border-b border-gray-200 pb-3 font-display text-lg font-extrabold text-[#111111]">
              Request Correction or Withdrawal
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#4B5563]">
              Need to fix a detail or withdraw your submitted report? Send a request to
              platform moderators.
            </p>

            {requestError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-[#111111] bg-[#FEE2E2] p-3 text-xs font-medium text-[#111111]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
                <span>{requestError}</span>
              </div>
            )}

            {requestSuccess && (
              <div
                role="status"
                className="mt-3 flex items-start gap-2 rounded-lg border border-[#111111] bg-[#D1FAE5] p-3 text-xs font-medium text-[#111111]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18C784]" />
                <span>{requestSuccess}</span>
              </div>
            )}

            <form onSubmit={handleRequestSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="request-type"
                  className="block text-xs font-bold uppercase text-[#111111]"
                >
                  Request Type
                </label>
                <select
                  id="request-type"
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value)}
                  className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="correction">Request Detail Correction</option>
                  <option value="withdrawal">Request Report Withdrawal</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="request-reason"
                  className="block text-xs font-bold uppercase text-[#111111]"
                >
                  Details / Reason
                </label>
                <textarea
                  id="request-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe what needs to be corrected or why you wish to withdraw this report..."
                  className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="neo-btn w-full cursor-pointer rounded-lg bg-[#E0EDFF] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#4D91F7]"
              >
                Submit Request
              </button>
            </form>

            {caseItem.correctionRequests && caseItem.correctionRequests.length > 0 && (
              <div className="mt-5 border-t border-gray-200 pt-4">
                <h3 className="text-xs font-bold uppercase text-[#4B5563]">
                  Submitted Requests
                </h3>
                <ul className="mt-2 space-y-2">
                  {caseItem.correctionRequests.map((req) => (
                    <li
                      key={req.id}
                      className="rounded-lg border border-[#111111] bg-[#F5F7FA] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="uppercase text-[#111111]">{req.type}</span>
                        <span className="text-[#2563EB]">{req.status}</span>
                      </div>
                      <p className="mt-1 text-[#374151]">{req.reason}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>
    </PortalLayout>
  );
}
