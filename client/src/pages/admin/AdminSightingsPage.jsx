import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, Eye } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import AuthorizedImage from '../../components/AuthorizedImage';
import SightingPinInfo from '../../components/SightingPinInfo';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { ADMIN_NAV_ITEMS } from './adminNav';

const SIGHTING_STATUSES = [
  'Pending Review',
  'Under Review',
  'Escalated to Police',
  'Reviewed',
  'Dismissed',
];

/**
 * Admin Sighting Review Queue (/admin/sightings)
 * Lets administrators inspect private sighting reports and escalate valid leads.
 */
export default function AdminSightingsPage() {
  const { user } = useAuth();
  const { getAllSightingsForAdmin, reviewSightingAsAdmin } = useCases();

  const allSightings = getAllSightingsForAdmin(user);
  const [statusFilter, setStatusFilter] = useState('All');
  const [notesById, setNotesById] = useState({});
  const [statusById, setStatusById] = useState({});
  const [escalateCaseById, setEscalateCaseById] = useState({});
  const [feedback, setFeedback] = useState('');

  const filtered = allSightings.filter(
    (s) => statusFilter === 'All' || s.status === statusFilter
  );

  const handleReviewSubmit = async (e, item) => {
    e.preventDefault();
    const chosenStatus = statusById[item.id] || item.status;
    const chosenNote =
      notesById[item.id] !== undefined ? notesById[item.id] : item.reviewNote;
    const markLead =
      escalateCaseById[item.id] !== undefined
        ? escalateCaseById[item.id]
        : chosenStatus === 'Escalated to Police';

    const res = await reviewSightingAsAdmin(user, item.id, {
      status: chosenStatus,
      reviewNote: chosenNote,
      markCaseLeadReceived: markLead,
    });

    if (res.ok) {
      setFeedback(`Updated sighting ${item.id} to "${chosenStatus}".`);
    }
  };

  return (
    <PortalLayout
      portalTitle="Sighting Review Queue"
      subtitle="Inspect private community sighting submissions before escalating leads to authorized police coordinators."
      navItems={ADMIN_NAV_ITEMS}
    >
      {feedback && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-xl border-2 border-[#111111] bg-[#D1FAE5] p-3.5 text-sm font-medium text-[#111111]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#18C784]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#111111] bg-white p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#111111]">
          <Eye className="h-4 w-4 text-[#2563EB]" />
          <span>Showing {filtered.length} sighting submission(s)</span>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter sightings by status"
          className="rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {SIGHTING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#111111] bg-white p-10 text-center text-sm text-[#4B5563]">
          No sighting submissions match this filter.
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((item) => {
            const currentChoice = statusById[item.id] || item.status;
            const currentNote =
              notesById[item.id] !== undefined ? notesById[item.id] : item.reviewNote;
            const markLeadChecked =
              escalateCaseById[item.id] !== undefined
                ? escalateCaseById[item.id]
                : currentChoice === 'Escalated to Police';

            return (
              <article
                key={item.id}
                className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] sm:p-6"
              >
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left: Sighting Info */}
                  <div className="lg:col-span-7">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-[#2563EB]">
                        {item.id} · Case {item.caseId} ({item.casePersonName})
                      </span>
                      <span className="rounded-md border border-[#111111] bg-[#FFF3BF] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                        {item.status}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs font-semibold text-[#4B5563]">
                      Submitted privately by: {item.reporterName}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#374151]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {item.sightingDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {item.sightingTime}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <SightingPinInfo
                        city={item.city}
                        approximateArea={item.approximateArea}
                        landmarkNote={item.landmarkNote}
                      />
                    </div>

                    <p className="mt-3 rounded-xl border border-gray-200 bg-[#F5F7FA] p-3.5 text-sm text-[#111111]">
                      {item.observation}
                    </p>

                    {item.photoUrl && (
                      <AuthorizedImage
                        src={item.photoUrl}
                        alt={`Sighting ${item.id}`}
                        className="mt-3 h-24 w-24 rounded-lg border-2 border-[#111111] object-cover"
                      />
                    )}
                  </div>

                  {/* Right: Review Form */}
                  <form
                    onSubmit={(e) => handleReviewSubmit(e, item)}
                    className="space-y-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4 lg:col-span-5"
                  >
                    <div>
                      <label
                        htmlFor={`sgt-status-${item.id}`}
                        className="block text-xs font-bold uppercase text-[#111111]"
                      >
                        Review Decision
                      </label>
                      <select
                        id={`sgt-status-${item.id}`}
                        value={currentChoice}
                        onChange={(e) =>
                          setStatusById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
                      >
                        {SIGHTING_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`sgt-note-${item.id}`}
                        className="block text-xs font-bold uppercase text-[#111111]"
                      >
                        Reviewer Note (Shared with reporter)
                      </label>
                      <textarea
                        id={`sgt-note-${item.id}`}
                        rows={2}
                        value={currentNote}
                        onChange={(e) =>
                          setNotesById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Add status note..."
                        className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#111111]">
                      <input
                        type="checkbox"
                        checked={markLeadChecked}
                        onChange={(e) =>
                          setEscalateCaseById((prev) => ({
                            ...prev,
                            [item.id]: e.target.checked,
                          }))
                        }
                        className="h-4 w-4"
                      />
                      Also set related case status to “Lead Received”
                    </label>

                    <button
                      type="submit"
                      className="neo-btn w-full cursor-pointer rounded-lg bg-[#4D91F7] px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
                    >
                      Save Review Decision
                    </button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PortalLayout>
  );
}
