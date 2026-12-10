import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Lock,
  Shield,
  Trash2,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import SightingLocationMapPicker from '../../components/SightingLocationMapPicker';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { DEMO_CITIES, formatLandmarkWithCoords } from '../../data/demoAreas';
import { COMMUNITY_NAV_ITEMS } from './communityNav';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_DEMO_FILE_BYTES = 2 * 1024 * 1024;

/**
 * Sighting Report Submission Form (/community/report-sighting)
 * Saves sighting reports privately to the authorized review queue.
 */
export default function ReportSightingPage() {
  const { user, refreshCurrentUser } = useAuth();
  const { getPublicAlerts, createSighting } = useCases();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const isWaitingVerification =
    user?.role === 'community' && user?.communityVerified === false;

  useEffect(() => {
    refreshCurrentUser?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const approvedAlerts = getPublicAlerts();
  const requestedCaseId = searchParams.get('caseId');
  const initialCaseId = approvedAlerts.some((a) => a.id === requestedCaseId)
    ? requestedCaseId
    : approvedAlerts[0]?.id || '';

  const today = new Date().toISOString().split('T')[0];

  const [caseId, setCaseId] = useState(initialCaseId);
  const [sightingDate, setSightingDate] = useState(today);
  const [sightingTime, setSightingTime] = useState('12:00');
  const [city, setCity] = useState(DEMO_CITIES[0].city);
  const [approximateArea, setApproximateArea] = useState(DEMO_CITIES[0].areas[0]);
  const [landmarkNote, setLandmarkNote] = useState('');
  const [selectedMapLocation, setSelectedMapLocation] = useState(null);
  const [observation, setObservation] = useState('');

  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoName, setPhotoName] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [confirmedConduct, setConfirmedConduct] = useState(false);
  const [error, setError] = useState('');

  const currentCityObj =
    DEMO_CITIES.find((c) => c.city === city) || DEMO_CITIES[0];

  const handleCityChange = (nextCity) => {
    setCity(nextCity);
    setSelectedMapLocation(null);
    const matched = DEMO_CITIES.find((c) => c.city === nextCity);
    if (matched && matched.areas.length > 0) {
      setApproximateArea(matched.areas[0]);
    }
  };

  const handleAreaChange = (nextArea) => {
    setApproximateArea(nextArea);
    setSelectedMapLocation(null);
  };

  const handlePhotoChange = (e) => {
    setPhotoError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setPhotoError('Please upload a JPG, PNG, or WEBP image file.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_DEMO_FILE_BYTES) {
      setPhotoError('Image must be 2 MB or smaller in this browser prototype.');
      e.target.value = '';
      return;
    }

    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoUrl(String(reader.result || ''));
      setPhotoName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhotoUrl('');
    setPhotoFile(null);
    setPhotoName('');
    setPhotoError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!caseId) {
      setError('Please select a related approved missing-person alert.');
      return;
    }

    if (!sightingDate || sightingDate > today) {
      setError('Please enter a valid sighting date (cannot be in the future).');
      return;
    }

    if (!sightingTime) {
      setError('Please enter the approximate time of the sighting.');
      return;
    }

    if (!selectedMapLocation) {
      setError(
        'Please select the sighting location on the map (click on the map, pick a fetched match, or pin the area center).'
      );
      return;
    }

    if (observation.trim().length < 15) {
      setError('Please provide a clear observation (at least 15 characters).');
      return;
    }

    if (!confirmedConduct) {
      setError(
        'Please confirm that you observed safely without approaching or following anyone.'
      );
      return;
    }

    const result = await createSighting(user, {
      caseId,
      sightingDate,
      sightingTime,
      city,
      approximateArea,
      landmarkNote: formatLandmarkWithCoords(landmarkNote, selectedMapLocation),
      observation,
      photoUrl,
      photoFile,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    navigate('/community/my-reports', {
      state: { submittedId: result.createdSighting.id },
    });
  };

  return (
    <PortalLayout
      portalTitle="Submit a Possible Sighting"
      subtitle="All sightings are stored privately and reviewed by authorized moderators—never auto-published."
      navItems={COMMUNITY_NAV_ITEMS}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Field Safety Warning */}
        <div className="flex items-start gap-3 rounded-xl border-2 border-[#111111] bg-[#FFF3BF] p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" />
          <div className="text-xs leading-relaxed text-[#111111] sm:text-sm">
            <p className="font-bold">Do not approach, follow, or confront anyone.</p>
            <p className="mt-0.5">
              Never identify or contact a person based on an unverified sighting. Only share
              factual observations for review through authorized channels.
            </p>
          </div>
        </div>

        {isWaitingVerification ? (
          <div className="rounded-2xl border-2 border-[#111111] bg-white p-8 shadow-[4px_4px_0px_#111111]">
            <div className="inline-flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#FFF3BF] px-3 py-1 text-xs font-extrabold text-[#111111]">
              <Shield className="h-4 w-4" />
              WAITING FOR ADMIN VERIFICATION
            </div>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-[#111111]">
              Sighting Reporting Will Unlock After Admin Approval
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#374151]">
              Your community account is currently under Administrator review to verify that all
              members reporting sightings are genuine. Until approved, you can view active
              missing-person alerts in your area, but sighting submission is paused.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/community/alerts"
                className="neo-btn rounded-lg bg-[#4D91F7] px-5 py-2.5 text-sm font-bold text-[#111111] hover:bg-[#66A3FA]"
              >
                View Missing-Person Alerts
              </Link>
              <Link
                to="/community/dashboard"
                className="neo-btn rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-[#111111] hover:bg-[#F5F7FA]"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        ) : approvedAlerts.length === 0 ? (
          <div className="rounded-2xl border-2 border-[#111111] bg-white p-8 text-center">
            <p className="font-display text-lg font-bold text-[#111111]">
              No active approved alerts available right now
            </p>
            <p className="mt-1 text-sm text-[#4B5563]">
              Sightings can only be submitted for moderator-approved active cases.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111] sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111111]">
                <Lock className="h-4 w-4 text-[#2563EB]" />
                Private Sighting Details
              </h2>
              <span className="rounded-md border border-[#111111] bg-[#E0EDFF] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                Sent to Authorized Review Queue
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border-2 border-[#111111] bg-[#FEE2E2] p-3.5 text-sm font-medium text-[#111111]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="sighting-case"
                  className="block text-sm font-semibold text-[#111111]"
                >
                  Related Missing-Person Alert
                </label>
                <select
                  id="sighting-case"
                  value={caseId}
                  onChange={(e) => setCaseId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                >
                  {approvedAlerts.map((alert) => (
                    <option key={alert.id} value={alert.id}>
                      {alert.id} — {alert.personName} ({alert.city} · {alert.approximateArea})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sighting-date"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Sighting Date
                  </label>
                  <input
                    id="sighting-date"
                    type="date"
                    max={today}
                    value={sightingDate}
                    onChange={(e) => setSightingDate(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="sighting-time"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Approximate Time
                  </label>
                  <input
                    id="sighting-time"
                    type="time"
                    value={sightingTime}
                    onChange={(e) => setSightingTime(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sighting-city"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    City
                  </label>
                  <select
                    id="sighting-city"
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  >
                    {DEMO_CITIES.map((c) => (
                      <option key={c.city} value={c.city}>
                        {c.city}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sighting-area"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Approximate Area
                  </label>
                  <select
                    id="sighting-area"
                    value={approximateArea}
                    onChange={(e) => handleAreaChange(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  >
                    {currentCityObj.areas.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="sighting-landmark"
                  className="block text-sm font-semibold text-[#111111]"
                >
                  Approximate Location / Public Landmark
                </label>
                <input
                  id="sighting-landmark"
                  type="text"
                  value={landmarkNote}
                  onChange={(e) => setLandmarkNote(e.target.value)}
                  placeholder="Type a road, square, bus stand, or landmark (e.g., Rajwada Gate)"
                  className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <SightingLocationMapPicker
                city={city}
                approximateArea={approximateArea}
                locationQuery={landmarkNote}
                selectedCoords={selectedMapLocation}
                onSelectLocation={setSelectedMapLocation}
                onClearLocation={() => setSelectedMapLocation(null)}
              />

              <div>
                <label
                  htmlFor="sighting-observation"
                  className="block text-sm font-semibold text-[#111111]"
                >
                  Written Observation
                </label>
                <textarea
                  id="sighting-observation"
                  rows={4}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Describe clothing, direction of travel, or objective details observed..."
                  className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  required
                />
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#111111]">
                  Optional Photograph (JPG, PNG, or WEBP · Max 2 MB)
                </span>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="neo-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#F5F7FA] px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#E0EDFF]">
                    <Camera className="h-4 w-4" />
                    Attach Photo
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>

                  {photoUrl && (
                    <div className="flex items-center gap-3">
                      <img
                        src={photoUrl}
                        alt="Sighting attachment preview"
                        className="h-14 w-14 rounded-lg border-2 border-[#111111] object-cover"
                      />
                      <div className="text-xs">
                        <p className="font-bold text-[#111111]">{photoName}</p>
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="mt-0.5 inline-flex cursor-pointer items-center gap-1 font-semibold text-[#E5484D] hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                {photoError && (
                  <p className="mt-1.5 text-xs font-semibold text-[#E5484D]">
                    {photoError}
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5 text-xs leading-relaxed text-[#374151]">
                <input
                  type="checkbox"
                  checked={confirmedConduct}
                  onChange={(e) => setConfirmedConduct(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#111111]"
                />
                <span>
                  I confirm I did not follow, confront, or detain anyone, and I understand
                  this report will be stored privately for authorized review.
                </span>
              </label>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => navigate('/community/alerts')}
                className="neo-btn cursor-pointer rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="neo-btn cursor-pointer rounded-lg bg-[#4D91F7] px-6 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
              >
                Submit Private Sighting
              </button>
            </div>
          </form>
        )}
      </div>
    </PortalLayout>
  );
}
