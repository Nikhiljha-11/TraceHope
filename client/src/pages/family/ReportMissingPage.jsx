import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  FileText,
  Lock,
  Shield,
  Trash2,
} from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { DEMO_CITIES } from '../../data/demoAreas';
import { FAMILY_NAV_ITEMS } from './familyNav';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_FIR_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_DEMO_FILE_BYTES = 2 * 1024 * 1024; // 2 MB limit for browser demo storage

/**
 * Missing-Person Report Submission Form (/family/report-missing)
 * Separates public alert fields from private family/FIR references and validates image uploads.
 */
export default function ReportMissingPage() {
  const { user } = useAuth();
  const { createFamilyCase } = useCases();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const firInputRef = useRef(null);

  const today = new Date().toISOString().split('T')[0];

  const [personName, setPersonName] = useState('');
  const [age, setAge] = useState('');
  const [isVulnerable, setIsVulnerable] = useState(false);
  const [lastSeenDate, setLastSeenDate] = useState(today);
  const [city, setCity] = useState(DEMO_CITIES[0].city);
  const [approximateArea, setApproximateArea] = useState(DEMO_CITIES[0].areas[0]);
  const [areaNote, setAreaNote] = useState('');
  const [description, setDescription] = useState('');

  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoName, setPhotoName] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [photoAuthorized, setPhotoAuthorized] = useState(false);

  const [contactPhone, setContactPhone] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [firReference, setFirReference] = useState('');
  const [policeStation, setPoliceStation] = useState('');
  const [firDocument, setFirDocument] = useState(null);
  const [firDocumentFile, setFirDocumentFile] = useState(null);
  const [firError, setFirError] = useState('');

  const [error, setError] = useState('');

  const currentCityObj =
    DEMO_CITIES.find((c) => c.city === city) || DEMO_CITIES[0];
  const numericAge = age === '' ? null : Number(age);
  const showsMinorSafeguard = numericAge !== null && !Number.isNaN(numericAge) && numericAge < 18;

  const handleCityChange = (nextCity) => {
    setCity(nextCity);
    const matched = DEMO_CITIES.find((c) => c.city === nextCity);
    if (matched && matched.areas.length > 0) {
      setApproximateArea(matched.areas[0]);
    }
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

  const handleFirFileChange = (e) => {
    setFirError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_FIR_TYPES.includes(file.type)) {
      setFirError('FIR document must be a PDF, JPG, PNG, or WEBP file.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_DEMO_FILE_BYTES) {
      setFirError('FIR document must be 2 MB or smaller in this browser prototype.');
      e.target.value = '';
      return;
    }

    setFirDocumentFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setFirDocument({
        fileName: file.name,
        mimeType: file.type,
        dataUrl: String(reader.result || ''),
        uploadedAt: new Date().toISOString(),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveFir = () => {
    setFirDocument(null);
    setFirDocumentFile(null);
    setFirError('');
    if (firInputRef.current) {
      firInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (personName.trim().length < 2) {
      setError('Please enter the missing person’s name (at least 2 characters).');
      return;
    }

    if (
      age === '' ||
      Number.isNaN(Number(age)) ||
      Number(age) < 0 ||
      Number(age) > 120
    ) {
      setError('Please enter a valid age between 0 and 120.');
      return;
    }

    if (!lastSeenDate || lastSeenDate > today) {
      setError('Please select a valid last-seen date (cannot be in the future).');
      return;
    }

    if (description.trim().length < 15) {
      setError('Please write a helpful description (at least 15 characters).');
      return;
    }

    if (!photoAuthorized) {
      setError(
        'Please confirm authorization to submit this report and any uploaded photograph.'
      );
      return;
    }

    if (contactPhone.trim().length < 7) {
      setError('Please provide a private family contact phone number.');
      return;
    }

    if (homeAddress.trim().length < 5) {
      setError(
        'Please provide a private home address (stored confidentially and never published).'
      );
      return;
    }

    if (firReference.trim().length < 4) {
      setError(
        'Please enter your Police FIR / Complaint Reference Number first before submitting.'
      );
      return;
    }

    if (!firDocument) {
      setError(
        'Please upload the Police FIR document (PDF or image) so Admin and Police can verify your request.'
      );
      return;
    }

    const result = await createFamilyCase(user, {
      personName,
      age,
      isVulnerable,
      lastSeenDate,
      city,
      approximateArea,
      areaNote,
      description,
      photoUrl,
      photoFile,
      photoAuthorized,
      contactPhone,
      homeAddress,
      firReference,
      policeStation,
      firDocument,
      firDocumentFile,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    navigate(`/family/cases/${result.createdCase.id}`, {
      state: { justSubmitted: true },
    });
  };

  return (
    <PortalLayout
      portalTitle="Report a Missing Person"
      subtitle="All reports are reviewed by administrators before any area alert is published."
      navItems={FAMILY_NAV_ITEMS}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mx-auto max-w-4xl space-y-6"
      >
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border-2 border-[#111111] bg-[#FEE2E2] p-4 text-sm font-medium text-[#111111]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" />
            <span>{error}</span>
          </div>
        )}

        {/* Section 1: Public Alert Information */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <h2 className="font-display text-lg font-extrabold text-[#111111]">
              1. Person &amp; Last-Seen Details
            </h2>
            <span className="rounded-md border border-[#111111] bg-[#E0EDFF] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
              Shown in alerts only after approval
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="person-name"
                className="block text-sm font-semibold text-[#111111]"
              >
                Person’s Name (or authorized display name)
              </label>
              <input
                id="person-name"
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="e.g., Maya R. (fictional demo)"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="person-age"
                className="block text-sm font-semibold text-[#111111]"
              >
                Age (years)
              </label>
              <input
                id="person-age"
                type="number"
                min="0"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g., 24"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>
          </div>

          {showsMinorSafeguard && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border-2 border-[#111111] bg-[#FFF3BF] p-3.5 text-xs leading-relaxed text-[#111111] sm:text-sm">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
              <span>
                <strong>Minor Safeguarding Active:</strong> Reports for individuals under
                18 receive enhanced privacy review and strict moderation before alerting.
              </span>
            </div>
          )}

          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
            <input
              type="checkbox"
              checked={isVulnerable}
              onChange={(e) => setIsVulnerable(e.target.checked)}
              className="h-4 w-4 rounded border-[#111111]"
            />
            <span>
              Flag as vulnerable person requiring priority safeguarding (e.g., elderly or
              medical condition — do not include sensitive medical records publicly)
            </span>
          </label>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="last-seen-date"
                className="block text-sm font-semibold text-[#111111]"
              >
                Last-Seen Date
              </label>
              <input
                id="last-seen-date"
                type="date"
                max={today}
                value={lastSeenDate}
                onChange={(e) => setLastSeenDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="last-seen-city"
                className="block text-sm font-semibold text-[#111111]"
              >
                City
              </label>
              <select
                id="last-seen-city"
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
                htmlFor="last-seen-area"
                className="block text-sm font-semibold text-[#111111]"
              >
                Approximate Area
              </label>
              <select
                id="last-seen-area"
                value={approximateArea}
                onChange={(e) => setApproximateArea(e.target.value)}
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

          <div className="mt-4">
            <label
              htmlFor="area-note"
              className="block text-sm font-semibold text-[#111111]"
            >
              Approximate Landmark Note (Optional — avoid exact home addresses)
            </label>
            <input
              id="area-note"
              type="text"
              value={areaNote}
              onChange={(e) => setAreaNote(e.target.value)}
              placeholder="e.g., Near Central Transit South Entrance"
              className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <label
              htmlFor="description"
              className="block text-sm font-semibold text-[#111111]"
            >
              Written Description
            </label>
            <textarea
              id="description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe clothing worn, height/build, accessories, or helpful non-sensitive details..."
              className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
              required
            />
          </div>
        </section>

        {/* Section 2: Authorized Photograph */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <h2 className="font-display text-lg font-extrabold text-[#111111]">
              2. Authorized Photograph (Optional for Demo)
            </h2>
            <span className="text-xs font-medium text-[#4B5563]">
              JPG, PNG, or WEBP · Max 2 MB
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            <label className="neo-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#F5F7FA] px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#E0EDFF]">
              <Camera className="h-4 w-4" />
              Choose Photograph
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
                  alt="Authorized upload preview"
                  className="h-16 w-16 rounded-lg border-2 border-[#111111] object-cover"
                />
                <div className="text-xs">
                  <p className="font-bold text-[#111111]">{photoName}</p>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="mt-1 inline-flex cursor-pointer items-center gap-1 font-semibold text-[#E5484D] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          {photoError && (
            <p className="mt-2 text-xs font-semibold text-[#E5484D]">{photoError}</p>
          )}

          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#111111] bg-[#F5F7FA] p-3.5 text-xs leading-relaxed text-[#374151]">
            <input
              type="checkbox"
              checked={photoAuthorized}
              onChange={(e) => setPhotoAuthorized(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#111111]"
            />
            <span>
              I confirm I am an authorized family representative and have permission to
              share this report and any uploaded photograph. Do not upload real people’s
              photos during demo testing.
            </span>
          </label>
        </section>

        {/* Section 3: Private Family & FIR Reference Details */}
        <section className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#111111]">
              <Lock className="h-4 w-4 text-[#2563EB]" />
              3. Private Contact &amp; Police Reference
            </h2>
            <span className="rounded-md border border-[#111111] bg-[#FFD21F] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
              Private — Never Shown Publicly
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-phone"
                className="block text-sm font-semibold text-[#111111]"
              >
                Family Contact Phone
              </label>
              <input
                id="contact-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="e.g., +91-90000-00000 (demo)"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="home-address"
                className="block text-sm font-semibold text-[#111111]"
              >
                Private Home Address
              </label>
              <input
                id="home-address"
                type="text"
                value={homeAddress}
                onChange={(e) => setHomeAddress(e.target.value)}
                placeholder="Stored privately for moderator/police verification"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="fir-ref"
                className="block text-sm font-semibold text-[#111111]"
              >
                Police Complaint / FIR Reference Number (Required)
              </label>
              <input
                id="fir-ref"
                type="text"
                value={firReference}
                onChange={(e) => setFirReference(e.target.value)}
                placeholder="e.g., DEMO-FIR-2026-205"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="police-station"
                className="block text-sm font-semibold text-[#111111]"
              >
                Police Station / Precinct Name (Optional)
              </label>
              <input
                id="police-station"
                type="text"
                value={policeStation}
                onChange={(e) => setPoliceStation(e.target.value)}
                placeholder="e.g., Northside Station"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#111111]">
                Upload Police FIR Document (Required · PDF, JPG, PNG, WEBP · Max 2 MB)
              </span>
              <span className="text-[11px] font-bold text-[#2563EB]">
                Reviewed by Admin &amp; Verified by Police
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="neo-btn inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]">
                <FileText className="h-4 w-4" />
                Upload FIR Document
                <input
                  ref={firInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFirFileChange}
                  className="sr-only"
                />
              </label>

              {firDocument && (
                <div className="flex items-center gap-2 rounded-lg border border-[#111111] bg-white px-3 py-1.5 text-xs">
                  <FileText className="h-4 w-4 text-[#2563EB]" />
                  <span className="font-bold text-[#111111]">
                    {firDocument.fileName}
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveFir}
                    className="ml-1 cursor-pointer font-semibold text-[#E5484D] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {firError && (
              <p className="mt-2 text-xs font-semibold text-[#E5484D]">{firError}</p>
            )}
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/family/cases')}
            className="neo-btn cursor-pointer rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="neo-btn cursor-pointer rounded-lg bg-[#4D91F7] px-7 py-3 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
          >
            Submit Missing-Person Report
          </button>
        </div>
      </form>
    </PortalLayout>
  );
}
