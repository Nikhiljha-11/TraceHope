import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Eye } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import AuthorizedImage from '../../components/AuthorizedImage';
import SightingPinInfo from '../../components/SightingPinInfo';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { POLICE_NAV_ITEMS } from './policeNav';

const POLICE_SIGHTING_STATUSES = [
  'Escalated to Police',
  'Reviewed',
  'Dismissed',
];

/**
 * Police Sightings Inspection Queue (/police/sightings)
 * Displays escalated sightings and sightings attached to assigned cases.
 */
export default function PoliceSightingsPage() {
  const { user } = useAuth();
  const { getPoliceSightings, reviewSightingAsPolice } = useCases();

  const sightings = getPoliceSightings(user);
  const [statusFilter, setStatusFilter] = useState('All');
  const [statusById, setStatusById] = useState({});
  const [notesById, setNotesById] = useState({});
  const [feedback, setFeedback] = useState('');

  const filtered = sightings.filter(
    (s) => statusFilter === 'All' || s.status === statusFilter
  );

  const handleSubmit = async (e, item) => {
    e.preventDefault();
    const nextStatus = statusById[item.id] || 'Reviewed';
    const nextNote =
      notesById[item.id] !== undefined ? notesById[item.id] : item.reviewNote;

    const res = await reviewSightingAsPolice(user, item.id, {
      status: nextStatus,
      reviewNote: nextNote,
    });

    if (res.ok) {
      setFeedback(`Updated sighting ${item.id} to "${nextStatus}".`);
    }
  };

  return (
    <PortalLayout
      portalTitle="Escalated Sighting Leads (Demo)"
      subtitle="Review sightings escalated by platform moderators or linked to your assigned cases."
      navItems={POLICE_NAV_ITEMS}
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

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#111111] bg-white p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#111111]">
          <Eye className="h-4 w-4 text-[#2563EB]" />
          <span>{filtered.length} relevant sighting lead(s)</span>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter sightings by status"
          className="rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {['Pending Review', 'Under Review', ...POLICE_SIGHTING_STATUSES].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#111111] bg-white p-10 text-center text-sm text-[#4B5563]">
          No sighting leads match this filter.
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((item) => {
            const currentStatus =
              statusById[item.id] ||
              (POLICE_SIGHTING_STATUSES.includes(item.status)
                ? item.status
                : 'Reviewed');
            const currentNote =
              notesById[item.id] !== undefined ? notesById[item.id] : item.reviewNote;

            return (
              <article
                key={item.id}
                className="rounded-2xl border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0px_#111111] sm:p-6"
              >
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-[#2563EB]">
                          {item.id} · Case {item.caseId} ({item.casePersonName})
                        </span>
                        <span className="rounded-md border border-[#111111] bg-[#E0EDFF] px-2.5 py-0.5 text-xs font-bold">
                          {item.status}
                        </span>
                      </div>

                      <Link
                        to={`/police/cases/${item.caseId}`}
                        className="text-xs font-bold text-[#2563EB] hover:underline"
                      >
                        Open Case File →
                      </Link>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#4B5563]">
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

                  <form
                    onSubmit={(e) => handleSubmit(e, item)}
                    className="space-y-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4 lg:col-span-5"
                  >
                    <div>
                      <label
                        htmlFor={`pol-sgt-status-${item.id}`}
                        className="block text-xs font-bold uppercase text-[#111111]"
                      >
                        Lead Assessment Status
                      </label>
                      <select
                        id={`pol-sgt-status-${item.id}`}
                        value={currentStatus}
                        onChange={(e) =>
                          setStatusById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm font-medium focus:border-[#2563EB] focus:outline-none"
                      >
                        {POLICE_SIGHTING_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`pol-sgt-note-${item.id}`}
                        className="block text-xs font-bold uppercase text-[#111111]"
                      >
                        Coordinator Review Note
                      </label>
                      <textarea
                        id={`pol-sgt-note-${item.id}`}
                        rows={2}
                        value={currentNote}
                        onChange={(e) =>
                          setNotesById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Record lead assessment..."
                        className="mt-1 w-full rounded-lg border-2 border-[#111111] bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="neo-btn w-full cursor-pointer rounded-lg bg-[#4D91F7] px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
                    >
                      Save Lead Review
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
