import { Link, useLocation } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Eye } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import AuthorizedImage from '../../components/AuthorizedImage';
import SightingPinInfo from '../../components/SightingPinInfo';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { COMMUNITY_NAV_ITEMS } from './communityNav';

const SIGHTING_STATUS_BG = {
  'Pending Review': '#FFF3BF',
  'Under Review': '#E0EDFF',
  'Escalated to Police': '#4D91F7',
  Reviewed: '#D1FAE5',
  Dismissed: '#E5E7EB',
};

/**
 * My Submitted Sightings (/community/my-reports)
 * Shows only sightings submitted by the signed-in community member.
 */
export default function CommunityMyReportsPage() {
  const { user } = useAuth();
  const { getCommunitySightings } = useCases();
  const location = useLocation();

  const mySightings = getCommunitySightings(user?.id);
  const submittedId = location.state?.submittedId;

  return (
    <PortalLayout
      portalTitle="My Submitted Sightings"
      subtitle="Only you and authorized reviewers can see your sighting submissions."
      navItems={COMMUNITY_NAV_ITEMS}
      actionButton={
        <Link
          to="/community/report-sighting"
          className="neo-btn inline-flex items-center gap-2 rounded-lg bg-[#4D91F7] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
        >
          <Eye className="h-4 w-4" />
          New Sighting Report
        </Link>
      }
    >
      {submittedId && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-xl border-2 border-[#111111] bg-[#D1FAE5] p-4 text-sm font-medium text-[#111111]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#18C784]" />
          <span>
            Sighting <strong>{submittedId}</strong> was saved privately and sent to the
            authorized review queue. Thank you for helping responsibly.
          </span>
        </div>
      )}

      {mySightings.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#111111] bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#111111]">
            You have not submitted any sighting reports yet
          </p>
          <p className="mt-1 text-sm text-[#4B5563]">
            Browse approved alerts in your area if you want to submit an observation.
          </p>
          <Link
            to="/community/alerts"
            className="neo-btn mt-4 inline-block rounded-lg bg-[#E0EDFF] px-5 py-2.5 text-sm font-semibold text-[#111111]"
          >
            View Approved Alerts
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {mySightings.map((item) => (
            <article
              key={item.id}
              className="neo-card rounded-2xl bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#2563EB]">
                  {item.id} · Ref: {item.caseId}
                </span>
                <span
                  className="rounded-md border border-[#111111] px-2.5 py-0.5 text-xs font-bold text-[#111111]"
                  style={{
                    backgroundColor:
                      SIGHTING_STATUS_BG[item.status] || '#F5F7FA',
                  }}
                >
                  {item.status}
                </span>
              </div>

              <h2 className="mt-2 font-display text-lg font-extrabold text-[#111111]">
                Related Alert: {item.casePersonName}
              </h2>

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#4B5563]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#111111]" />
                  {item.sightingDate}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#111111]" />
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

              <p className="mt-3 rounded-xl border border-gray-200 bg-[#F5F7FA] p-3 text-sm text-[#111111]">
                {item.observation}
              </p>

              {item.photoUrl && (
                <AuthorizedImage
                  src={item.photoUrl}
                  alt={`Sighting ${item.id} attachment`}
                  className="mt-3 h-24 w-24 rounded-lg border-2 border-[#111111] object-cover"
                />
              )}

              {item.reviewNote && (
                <p className="mt-3 text-xs font-medium text-[#2563EB]">
                  Reviewer update: {item.reviewNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </PortalLayout>
  );
}
