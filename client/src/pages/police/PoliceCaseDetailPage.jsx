import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  MapPin,
  MessageSquarePlus,
  Send,
  Shield,
  User,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import AuthorizedImage from '../../components/AuthorizedImage';
import SightingPinInfo from '../../components/SightingPinInfo';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { downloadAuthorizedFile } from '../../services/api';
import { POLICE_NAV_ITEMS } from './policeNav';

const POLICE_UPDATABLE_STATUSES = [
  'Under Review',
  'Approved',
  'Active',
  'Lead Received',
  'Resolved',
  'Closed',
];

/**
 * Police Case Detail & Investigation Workspace (/police/cases/:id)
 * Separates confidential internal investigation notes from family-visible updates.
 */
export default function PoliceCaseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const {
    getPoliceCaseById,
    getPoliceSightings,
    addInternalInvestigationNote,
    updatePoliceCaseStatusAndUpdate,
    verifyCaseAndPublishAlert,
  } = useCases();

  const caseItem = getPoliceCaseById(user, id);
  const relatedSightings = getPoliceSightings(user).filter(
    (s) => s.caseId === id
  );

  const [verificationNote, setVerificationNote] = useState('');
  const [verifyFeedback, setVerifyFeedback] = useState({ type: '', text: '' });

  const [internalNote, setInternalNote] = useState('');
  const [noteFeedback, setNoteFeedback] = useState({ type: '', text: '' });

  const [status, setStatus] = useState(caseItem?.status || 'Active');
  const [familyUpdate, setFamilyUpdate] = useState('');
  const [updateFeedback, setUpdateFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (caseItem) {
      setStatus(caseItem.status);
    }
  }, [caseItem?.id, caseItem?.status]);

  if (!caseItem) {
    return (
      <PortalLayout
        portalTitle="Case Not Found"
        subtitle="The requested case file could not be located."
        navItems={POLICE_NAV_ITEMS}
      >
        <div className="mx-auto max-w-lg rounded-2xl border-2 border-[#111111] bg-white p-8 text-center">
          <p className="text-sm text-[#4B5563]">
            Case {id} does not exist in the demo dataset.
          </p>
          <Link
            to="/police/cases"
            className="neo-btn mt-4 inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-5 py-2.5 text-sm font-semibold text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Cases
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const handleAddInternalNote = async (e) => {
    e.preventDefault();
    setNoteFeedback({ type: '', text: '' });
    const res = await addInternalInvestigationNote(user, caseItem.id, internalNote);
    if (!res.ok) {
      setNoteFeedback({ type: 'error', text: res.error });
      return;
    }
    setInternalNote('');
    setNoteFeedback({
      type: 'success',
      text: 'Confidential internal note saved (hidden from family and public views).',
    });
  };

  const handleUpdateAndPublish = async (e) => {
    e.preventDefault();
    setUpdateFeedback({ type: '', text: '' });
    const res = await updatePoliceCaseStatusAndUpdate(user, caseItem.id, {
      status,
      familyUpdateMessage: familyUpdate,
    });
    if (!res.ok) {
      setUpdateFeedback({ type: 'error', text: res.error });
      return;
    }
    setFamilyUpdate('');
    setUpdateFeedback({
      type: 'success',
      text: 'Investigation status updated and family-visible update published.',
    });
  };

  const handleFirVerification = async (decision) => {
    setVerifyFeedback({ type: '', text: '' });
    const res = await verifyCaseAndPublishAlert(user, caseItem.id, {
      decision,
      verificationNote,
      publishStatus: 'Active',
    });
    if (!res.ok) {
      setVerifyFeedback({ type: 'error', text: res.error });
      return;
    }
    setVerificationNote('');
    setVerifyFeedback({
      type: 'success',
      text:
        decision === 'verify'
          ? `FIR verified! Community alert is now active and ${res.notifiedCommunityCount} matching community member(s) were notified.`
          : 'FIR verification rejected and family notified.',
    });
  };

  return (
    <PortalLayout
      portalTitle={`Case File ${caseItem.id}: ${caseItem.personName} (Demo)`}
      subtitle="Simulated police coordination file — internal notes remain confidential."
      navItems={POLICE_NAV_ITEMS}
      actionButton={
        <Link
          to="/police/cases"
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
        >
          <ArrowLeft className="h-4 w-4" />
          All Cases
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Case overview, private refs, and related sightings */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={caseItem.status} />
                {caseItem.isMinor && (
                  <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-xs font-bold">
                    <Shield className="h-3.5 w-3.5" />
                    Minor Safeguard
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-[#4B5563]">
                Coordinator: {caseItem.assignedPoliceName || 'Unassigned'}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row">
              {caseItem.photoUrl ? (
                <AuthorizedImage
                  src={caseItem.photoUrl}
                  alt={caseItem.personName}
                  className="h-24 w-24 shrink-0 rounded-xl border-2 border-[#111111] object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#F5F7FA]">
                  <User className="h-7 w-7 text-[#4B5563]" />
                </div>
              )}

              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#111111]">
                  {caseItem.personName} (Age {caseItem.age})
                </h2>
                <div className="mt-2 space-y-1 text-sm text-[#374151]">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#2563EB]" />
                    {caseItem.city} · {caseItem.approximateArea}
                    {caseItem.areaNote ? ` (${caseItem.areaNote})` : ''}
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#2563EB]" />
                    Last seen {caseItem.lastSeenDate}
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-4 rounded-xl border border-gray-200 bg-[#F5F7FA] p-4 text-sm text-[#111111]">
              {caseItem.description}
            </p>
          </section>

          {/* Confidential Family & FIR References */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <h2 className="flex items-center gap-2 border-b border-gray-200 pb-3 font-display text-lg font-extrabold text-[#111111]">
              <Lock className="h-4 w-4 text-[#2563EB]" />
              Family Contact &amp; FIR Reference (Confidential)
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Reporter Name
                </dt>
                <dd className="mt-0.5 font-medium text-[#111111]">
                  {caseItem.privateInfo?.contactName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Contact Phone
                </dt>
                <dd className="mt-0.5 font-medium text-[#111111]">
                  {caseItem.privateInfo?.contactPhone}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Private Address
                </dt>
                <dd className="mt-0.5 font-medium text-[#111111]">
                  {caseItem.privateInfo?.homeAddress}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  FIR Reference / Station
                </dt>
                <dd className="mt-0.5 font-medium text-[#111111]">
                  {caseItem.privateInfo?.firReference || 'None'} (
                  {caseItem.privateInfo?.policeStation || 'N/A'})
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold uppercase text-[#4B5563]">
                  Uploaded FIR Document &amp; Verification Status
                </dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium text-[#111111]">
                  <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#F5F7FA] px-2.5 py-1 text-xs font-semibold">
                    <FileText className="h-3.5 w-3.5 text-[#2563EB]" />
                    {caseItem.privateInfo?.firDocument?.fileName || 'No document attached'}
                  </span>
                  <span className="rounded border border-[#111111] bg-[#E0EDFF] px-2.5 py-1 text-xs font-bold">
                    {caseItem.policeVerificationStatus || 'Not Forwarded'}
                  </span>
                  {caseItem.privateInfo?.firDocument?.dataUrl && (
                    <a
                      href={caseItem.privateInfo.firDocument.dataUrl}
                      download={caseItem.privateInfo.firDocument.fileName}
                      className="text-xs font-bold text-[#2563EB] underline"
                    >
                      Inspect / Download FIR
                    </a>
                  )}
                  {caseItem.privateInfo?.firDocument?.downloadUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadAuthorizedFile(
                          caseItem.privateInfo.firDocument.downloadUrl,
                          caseItem.privateInfo.firDocument.fileName
                        )
                      }
                      className="cursor-pointer text-xs font-bold text-[#2563EB] underline"
                    >
                      Inspect / Download FIR
                    </button>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Related Sighting Leads */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h2 className="font-display text-lg font-extrabold text-[#111111]">
                Related Sighting Leads ({relatedSightings.length})
              </h2>
              <Link
                to="/police/sightings"
                className="text-xs font-bold text-[#2563EB] hover:underline"
              >
                Open Sightings Queue
              </Link>
            </div>

            {relatedSightings.length === 0 ? (
              <p className="mt-4 text-sm text-[#4B5563]">
                No sightings linked to this case yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {relatedSightings.map((sgt) => (
                  <li
                    key={sgt.id}
                    className="rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5 text-sm"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#2563EB]">
                        {sgt.id} · {sgt.sightingDate} {sgt.sightingTime}
                      </span>
                      <span className="rounded border border-[#111111] bg-[#FFF3BF] px-2 py-0.5">
                        {sgt.status}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <SightingPinInfo
                        city={sgt.city}
                        approximateArea={sgt.approximateArea}
                        landmarkNote={sgt.landmarkNote}
                      />
                    </div>
                    <p className="mt-1.5 text-sm text-[#111111]">
                      {sgt.observation}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right column: FIR Verification + Confidential Internal Notes + Family Updates */}
        <div className="space-y-6 lg:col-span-5">
          {/* FIR Verification & Community Alert Release */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111111]">
                <BadgeCheck className="h-5 w-5 text-[#2563EB]" />
                FIR Verification &amp; Community Alert
              </h2>
              <span
                className={`rounded-md border border-[#111111] px-2.5 py-0.5 text-[11px] font-bold ${
                  caseItem.policeVerified
                    ? 'bg-[#D1FAE5]'
                    : caseItem.forwardedToPolice
                    ? 'bg-[#FFD21F]'
                    : 'bg-[#F5F7FA]'
                }`}
              >
                {caseItem.policeVerificationStatus || 'Not Forwarded'}
              </span>
            </div>

            {verifyFeedback.text && (
              <div
                role={verifyFeedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-3 flex items-start gap-2 rounded-lg border border-[#111111] p-3 text-xs font-medium ${
                  verifyFeedback.type === 'error' ? 'bg-[#FEE2E2]' : 'bg-[#D1FAE5]'
                }`}
              >
                {verifyFeedback.type === 'error' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18C784]" />
                )}
                <span>{verifyFeedback.text}</span>
              </div>
            )}

            {caseItem.policeVerified ? (
              <p className="mt-3 text-xs leading-relaxed text-[#374151]">
                This FIR has been verified by Police. Public alert details are active and
                area-matched community members receive notifications.
              </p>
            ) : !caseItem.forwardedToPolice ? (
              <p className="mt-3 text-xs leading-relaxed text-[#4B5563]">
                Awaiting initial Admin check and forwarding before Police FIR verification
                can occur.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-xs leading-relaxed text-[#374151]">
                  Admin checked and forwarded this report. Verify the FIR reference &amp;
                  document on the left before notifying the community.
                </p>

                <textarea
                  rows={2}
                  value={verificationNote}
                  onChange={(e) => setVerificationNote(e.target.value)}
                  placeholder="Optional verification update for family..."
                  className="w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleFirVerification('verify')}
                    className="neo-btn flex-1 cursor-pointer rounded-lg bg-[#4D91F7] px-3.5 py-2.5 text-xs font-bold text-[#111111] hover:bg-[#66A3FA]"
                  >
                    Verify FIR &amp; Notify Community
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFirVerification('reject')}
                    className="neo-btn cursor-pointer rounded-lg bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]"
                  >
                    Reject FIR
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Confidential Internal Notes */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111111]">
                <Lock className="h-4 w-4 text-[#E5484D]" />
                Internal Investigation Notes
              </h2>
              <span className="rounded-md border border-[#111111] bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-bold text-[#991B1B]">
                Confidential · Police Only
              </span>
            </div>

            {noteFeedback.text && (
              <div
                role={noteFeedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-3 flex items-start gap-2 rounded-lg border border-[#111111] p-3 text-xs font-medium ${
                  noteFeedback.type === 'error' ? 'bg-[#FEE2E2]' : 'bg-[#D1FAE5]'
                }`}
              >
                {noteFeedback.type === 'error' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18C784]" />
                )}
                <span>{noteFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleAddInternalNote} className="mt-4 space-y-3">
              <textarea
                rows={3}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder="Add confidential internal coordination note (never visible to families or public)..."
                aria-label="Confidential internal investigation note"
                className="w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                required
              />
              <button
                type="submit"
                className="neo-btn inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#FFD21F] px-4 py-2 text-sm font-semibold text-[#111111]"
              >
                <MessageSquarePlus className="h-4 w-4" />
                Save Confidential Note
              </button>
            </form>

            <ul className="mt-5 space-y-2.5">
              {!caseItem.internalNotes || caseItem.internalNotes.length === 0 ? (
                <li className="text-xs text-[#4B5563]">
                  No internal investigation notes recorded yet.
                </li>
              ) : (
                caseItem.internalNotes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-xl border border-[#111111] bg-[#FFF3BF]/50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-[#111111]">
                      <span>{note.authorName}</span>
                      <span className="inline-flex items-center gap-1 text-[#4B5563]">
                        <Clock className="h-3 w-3" />
                        {new Date(note.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#111111]">{note.text}</p>
                  </li>
                ))
              )}
            </ul>
          </section>

          {/* Status & Family-Visible Updates */}
          <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
            <h2 className="border-b border-gray-200 pb-3 font-display text-lg font-extrabold text-[#111111]">
              Update Status &amp; Publish Family Update
            </h2>

            {updateFeedback.text && (
              <div
                role={updateFeedback.type === 'error' ? 'alert' : 'status'}
                className={`mt-3 flex items-start gap-2 rounded-lg border border-[#111111] p-3 text-xs font-medium ${
                  updateFeedback.type === 'error' ? 'bg-[#FEE2E2]' : 'bg-[#D1FAE5]'
                }`}
              >
                {updateFeedback.type === 'error' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18C784]" />
                )}
                <span>{updateFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdateAndPublish} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="police-case-status"
                  className="block text-xs font-bold uppercase text-[#111111]"
                >
                  Investigation Status
                </label>
                <select
                  id="police-case-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
                >
                  {POLICE_UPDATABLE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="police-family-update"
                  className="block text-xs font-bold uppercase text-[#111111]"
                >
                  Family-Visible Update (Optional)
                </label>
                <textarea
                  id="police-family-update"
                  rows={3}
                  value={familyUpdate}
                  onChange={(e) => setFamilyUpdate(e.target.value)}
                  placeholder="Write an appropriate, non-confidential update visible to the family..."
                  className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="submit"
                  className="neo-btn inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
                >
                  <Send className="h-4 w-4" />
                  Save Status &amp; Publish Update
                </button>

                {caseItem.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={async () => {
                      setUpdateFeedback({ type: '', text: '' });
                      const res = await updatePoliceCaseStatusAndUpdate(user, caseItem.id, {
                        status: 'Resolved',
                        familyUpdateMessage:
                          familyUpdate.trim() ||
                          `Good news: ${caseItem.personName} (${caseItem.id}) has been safely located. Case marked Resolved.`,
                      });
                      if (!res.ok) {
                        setUpdateFeedback({ type: 'error', text: res.error });
                        return;
                      }
                      setFamilyUpdate('');
                      setUpdateFeedback({
                        type: 'success',
                        text: 'Marked Resolved (Person Found) and sent notification to Family & Community.',
                      });
                    }}
                    className="neo-btn inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#D1FAE5] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#18C784]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Person Found (Resolved) &amp; Notify Family
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      </div>
    </PortalLayout>
  );
}
