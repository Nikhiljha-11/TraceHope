import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Flag,
  Lock,
  Search,
  Send,
  Shield,
  UserCheck,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { downloadAuthorizedFile } from '../../services/api';
import { CASE_STATUSES } from '../../data/caseStatuses';
import { ADMIN_NAV_ITEMS } from './adminNav';

/**
 * Admin Case Review & Police Coordination (/admin/cases)
 * Lets moderators approve, reject, flag, resolve family requests, and assign simulated police coordinators.
 */
export default function AdminCasesPage() {
  const { user, getPoliceAccounts } = useAuth();
  const {
    getAllCasesForAdmin,
    reviewCaseAsAdmin,
    forwardCaseToPolice,
    resolveCorrectionRequest,
  } = useCases();

  const allCases = getAllCasesForAdmin(user);
  const policeAccounts = getPoliceAccounts();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState(allCases[0]?.id || '');

  const filteredCases = allCases.filter((item) => {
    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter;
    const matchesFlag = !onlyFlagged || Boolean(item.flagged);
    const term = query.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.id.toLowerCase().includes(term) ||
      item.personName.toLowerCase().includes(term) ||
      item.city.toLowerCase().includes(term) ||
      item.approximateArea.toLowerCase().includes(term);
    return matchesStatus && matchesFlag && matchesSearch;
  });

  const selectedCase =
    filteredCases.find((c) => c.id === selectedCaseId) || filteredCases[0] || null;

  const [nextStatus, setNextStatus] = useState(selectedCase?.status || 'Under Review');
  const [flagged, setFlagged] = useState(Boolean(selectedCase?.flagged));
  const [assignedPoliceId, setAssignedPoliceId] = useState(
    selectedCase?.assignedPoliceId || ''
  );
  const [moderatorNote, setModeratorNote] = useState('');
  const [publishNotification, setPublishNotification] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!selectedCase) return;
    setNextStatus(selectedCase.status);
    setFlagged(Boolean(selectedCase.flagged));
    setAssignedPoliceId(selectedCase.assignedPoliceId || '');
    setModeratorNote('');
  }, [selectedCase?.id, selectedCase?.status, selectedCase?.flagged, selectedCase?.assignedPoliceId]);

  const handleSaveModeration = async (e) => {
    e.preventDefault();
    if (!selectedCase) return;
    setFeedback({ type: '', text: '' });

    const policeObj = policeAccounts.find((p) => p.id === assignedPoliceId);
    const result = await reviewCaseAsAdmin(user, selectedCase.id, {
      status: nextStatus,
      flagged,
      moderatorNote,
      publishNotification,
      assignedPoliceId,
      assignedPoliceName: policeObj?.name || '',
    });

    if (!result.ok) {
      setFeedback({ type: 'error', text: result.error });
      return;
    }

    setModeratorNote('');
    setFeedback({
      type: 'success',
      text: `Updated case ${selectedCase.id} and logged action to audit logs.`,
    });
  };

  const handleForwardToPolice = async () => {
    if (!selectedCase) return;
    setFeedback({ type: '', text: '' });
    const targetPoliceId = assignedPoliceId || policeAccounts[0]?.id || '';
    const policeObj = policeAccounts.find((p) => p.id === targetPoliceId);

    const res = await forwardCaseToPolice(user, selectedCase.id, {
      assignedPoliceId: targetPoliceId,
      assignedPoliceName: policeObj?.name || '',
      moderatorNote,
    });

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setModeratorNote('');
    setFeedback({
      type: 'success',
      text: `Checked case ${selectedCase.id} and forwarded to ${
        policeObj?.name || 'Police'
      } for FIR verification.`,
    });
  };

  const handleQuickDecision = async (quickStatus, shouldFlag = false) => {
    if (!selectedCase) return;
    const policeObj = policeAccounts.find((p) => p.id === assignedPoliceId);
    const result = await reviewCaseAsAdmin(user, selectedCase.id, {
      status: quickStatus,
      flagged: shouldFlag,
      moderatorNote:
        moderatorNote ||
        (quickStatus === 'Rejected'
          ? 'Submission could not be forwarded under platform guidelines.'
          : ''),
      publishNotification: true,
      assignedPoliceId,
      assignedPoliceName: policeObj?.name || '',
    });

    if (!result.ok) {
      setFeedback({ type: 'error', text: result.error });
      return;
    }

    setFeedback({
      type: 'success',
      text: `Case ${selectedCase.id} marked "${quickStatus}"${
        shouldFlag ? ' and flagged' : ''
      }.`,
    });
  };

  const handleRequestDecision = async (requestId, decision) => {
    if (!selectedCase) return;
    const res = await resolveCorrectionRequest(user, selectedCase.id, requestId, decision);
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: `Family request marked "${decision}" and recorded in audit logs.`,
      });
    }
  };

  return (
    <PortalLayout
      portalTitle="Admin Case Review"
      subtitle="Approve, reject, or flag reports, review supporting references, and coordinate with simulated police accounts."
      navItems={ADMIN_NAV_ITEMS}
    >
      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border-2 border-[#111111] bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by case ID, name, city, or area..."
            aria-label="Search cases in moderation queue"
            className="w-full rounded-lg border-2 border-[#111111] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#F5F7FA] px-3 py-2 text-xs font-bold">
          <input
            type="checkbox"
            checked={onlyFlagged}
            onChange={(e) => setOnlyFlagged(e.target.checked)}
            className="h-4 w-4"
          />
          Flagged Only
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List */}
        <div className="space-y-3 lg:col-span-5">
          {filteredCases.length === 0 ? (
            <div className="rounded-2xl border-2 border-[#111111] bg-white p-6 text-center text-sm text-[#4B5563]">
              No cases match your filters.
            </div>
          ) : (
            filteredCases.map((item) => {
              const isSelected = selectedCase?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedCaseId(item.id);
                    setFeedback({ type: '', text: '' });
                  }}
                  className={`w-full cursor-pointer rounded-2xl border-2 border-[#111111] p-4 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#E0EDFF] shadow-[4px_4px_0px_#111111]'
                      : 'bg-white hover:bg-[#F5F7FA]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#2563EB]">
                      {item.id}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.flagged && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-bold text-[#991B1B]">
                          <Flag className="h-3 w-3" />
                          Flagged
                        </span>
                      )}
                      {item.isMinor && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-[#FFD21F] px-2 py-0.5 text-[10px] font-bold">
                          <Shield className="h-3 w-3" />
                          Minor
                        </span>
                      )}
                      <StatusBadge status={item.status} />
                    </div>
                  </div>
                  <p className="mt-1.5 font-display text-base font-extrabold text-[#111111]">
                    {item.personName} (Age {item.age})
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.city} · {item.approximateArea}
                  </p>
                  {item.correctionRequests?.some((r) => r.status === 'Pending Review') && (
                    <p className="mt-1.5 text-[11px] font-bold text-[#E5484D]">
                      • Pending family correction/withdrawal request
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail & Moderation Controls */}
        <div className="lg:col-span-7">
          {!selectedCase ? (
            <div className="rounded-2xl border-2 border-[#111111] bg-white p-8 text-center text-sm text-[#4B5563]">
              Select a case to inspect details and moderate.
            </div>
          ) : (
            <div className="space-y-6 rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-4">
                <div>
                  <span className="text-xs font-extrabold text-[#2563EB]">
                    {selectedCase.id}
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
                    {selectedCase.personName} (Age {selectedCase.age})
                  </h2>
                  <p className="text-xs text-[#4B5563]">
                    {selectedCase.city} · {selectedCase.approximateArea} · Last seen{' '}
                    {selectedCase.lastSeenDate}
                  </p>
                </div>
                <StatusBadge status={selectedCase.status} />
              </div>

              {feedback.text && (
                <div
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  className={`flex items-start gap-2 rounded-xl border-2 border-[#111111] p-3.5 text-sm font-medium ${
                    feedback.type === 'error' ? 'bg-[#FEE2E2]' : 'bg-[#D1FAE5]'
                  }`}
                >
                  {feedback.type === 'error' ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18C784]" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                  Submitted Public Description
                </h3>
                <p className="mt-1.5 rounded-xl border border-gray-200 bg-[#F5F7FA] p-3.5 text-sm text-[#111111]">
                  {selectedCase.description}
                </p>
              </div>

              {/* Supporting Private References */}
              <div className="rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#111111]">
                    <Lock className="h-4 w-4 text-[#2563EB]" />
                    Supporting Family &amp; FIR References
                  </h3>
                  <span className="text-[11px] font-bold text-[#4B5563]">
                    Reference check only — not official police FIR verification
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-bold text-[#4B5563]">Family Contact</dt>
                    <dd className="text-[#111111]">
                      {selectedCase.privateInfo?.contactName} ·{' '}
                      {selectedCase.privateInfo?.contactPhone}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-[#4B5563]">FIR / Complaint Ref</dt>
                    <dd className="text-[#111111]">
                      {selectedCase.privateInfo?.firReference || 'None provided'} (
                      {selectedCase.privateInfo?.policeStation || 'No station listed'})
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="font-bold text-[#4B5563]">
                      Uploaded FIR Document &amp; Verification State
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-2 text-[#111111]">
                      <span className="inline-flex items-center gap-1 rounded border border-[#111111] bg-white px-2.5 py-1 font-semibold">
                        <FileText className="h-3.5 w-3.5 text-[#2563EB]" />
                        {selectedCase.privateInfo?.firDocument?.fileName ||
                          'No document attached'}
                      </span>
                      <span className="rounded border border-[#111111] bg-[#E0EDFF] px-2.5 py-1 font-bold">
                        {selectedCase.policeVerificationStatus || 'Not Forwarded'}
                      </span>
                      {selectedCase.privateInfo?.firDocument?.dataUrl && (
                        <a
                          href={selectedCase.privateInfo.firDocument.dataUrl}
                          download={selectedCase.privateInfo.firDocument.fileName}
                          className="font-bold text-[#2563EB] underline"
                        >
                          Inspect / Download FIR
                        </a>
                      )}
                      {selectedCase.privateInfo?.firDocument?.downloadUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadAuthorizedFile(
                              selectedCase.privateInfo.firDocument.downloadUrl,
                              selectedCase.privateInfo.firDocument.fileName
                            )
                          }
                          className="cursor-pointer font-bold text-[#2563EB] underline"
                        >
                          Inspect / Download FIR
                        </button>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Pending Correction / Withdrawal Requests */}
              {selectedCase.correctionRequests?.length > 0 && (
                <div className="rounded-xl border-2 border-[#111111] bg-[#FFF3BF] p-4">
                  <h3 className="font-display text-sm font-extrabold text-[#111111]">
                    Family Correction / Withdrawal Requests
                  </h3>
                  <div className="mt-2.5 space-y-2.5">
                    {selectedCase.correctionRequests.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-lg border border-[#111111] bg-white p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="uppercase">{req.type}</span>
                          <span className="text-[#2563EB]">{req.status}</span>
                        </div>
                        <p className="mt-1 text-[#374151]">{req.reason}</p>
                        {req.status === 'Pending Review' && (
                          <div className="mt-2 flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleRequestDecision(req.id, 'Approved')}
                              className="cursor-pointer rounded border border-[#111111] bg-[#D1FAE5] px-2.5 py-1 font-bold hover:bg-[#18C784]"
                            >
                              Approve {req.type === 'withdrawal' ? '& Close Case' : ''}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRequestDecision(req.id, 'Dismissed')}
                              className="cursor-pointer rounded border border-[#111111] bg-white px-2.5 py-1 font-bold hover:bg-[#FEE2E2]"
                            >
                              Dismiss
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2 border-t border-gray-200 pt-4">
                {!selectedCase.policeVerified && (
                  <button
                    type="button"
                    onClick={handleForwardToPolice}
                    className="neo-btn inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#4D91F7] px-3.5 py-2 text-xs font-bold text-[#111111] hover:bg-[#66A3FA]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {selectedCase.forwardedToPolice
                      ? 'Re-forward to Police'
                      : 'Check & Forward to Police'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleQuickDecision('Under Review', true)}
                  className="neo-btn cursor-pointer rounded-lg bg-[#FFD21F] px-3.5 py-2 text-xs font-bold text-[#111111]"
                >
                  Flag for Review
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDecision('Rejected', false)}
                  className="neo-btn cursor-pointer rounded-lg bg-[#FEE2E2] px-3.5 py-2 text-xs font-bold text-[#991B1B]"
                >
                  Reject Report
                </button>
              </div>

              {/* Full Moderation & Police Coordination Form */}
              <form
                onSubmit={handleSaveModeration}
                className="space-y-4 border-t border-gray-200 pt-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-case-status"
                      className="block text-xs font-bold uppercase text-[#111111]"
                    >
                      Case Status
                    </label>
                    <select
                      id="admin-case-status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
                    >
                      {CASE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-police-assign"
                      className="block text-xs font-bold uppercase text-[#111111]"
                    >
                      Coordinate with Police (Demo)
                    </label>
                    <select
                      id="admin-police-assign"
                      value={assignedPoliceId}
                      onChange={(e) => setAssignedPoliceId(e.target.value)}
                      className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="">Unassigned</option>
                      {policeAccounts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-mod-note"
                    className="block text-xs font-bold uppercase text-[#111111]"
                  >
                    Update / Notification Message for Family (Optional)
                  </label>
                  <textarea
                    id="admin-mod-note"
                    rows={2}
                    value={moderatorNote}
                    onChange={(e) => setModeratorNote(e.target.value)}
                    placeholder="Write an approved status update message..."
                    className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#111111]">
                      <input
                        type="checkbox"
                        checked={flagged}
                        onChange={(e) => setFlagged(e.target.checked)}
                        className="h-4 w-4"
                      />
                      Flag report for additional moderation checks
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#111111]">
                      <input
                        type="checkbox"
                        checked={publishNotification}
                        onChange={(e) => setPublishNotification(e.target.checked)}
                        className="h-4 w-4"
                      />
                      Publish update &amp; notify family account
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="neo-btn inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4D91F7] px-5 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
                  >
                    <UserCheck className="h-4 w-4" />
                    Save &amp; Log Action
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  );
}
