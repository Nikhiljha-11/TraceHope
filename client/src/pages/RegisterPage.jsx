import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BellRing,
  Eye,
  EyeOff,
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCases } from '../context/CasesContext';
import { DEMO_CITIES } from '../data/demoAreas';
import { getDashboardPath } from '../data/demoUsers';

const PUBLIC_ROLES = [
  {
    value: 'family',
    label: 'Family Member',
    description: 'Submit and track missing-person reports for your family.',
    icon: Users,
  },
  {
    value: 'community',
    label: 'Community Member',
    description: 'Receive area-based alerts and submit possible sighting leads.',
    icon: BellRing,
  },
];

const AFFILIATIONS = [
  'Local Resident / Neighbor',
  'Daily Commuter / Transit User',
  'Shopkeeper / Market Association',
  'Student / Campus Volunteer',
  'Registered NGO / Civic Volunteer',
  'Security / Community Watch',
];

const FAMILY_RELATIONSHIPS = [
  'Parent / Legal Guardian',
  'Spouse / Partner',
  'Sibling',
  'Son / Daughter',
  'Close Relative',
  'Legal Representative',
];

const ID_TYPES = [
  'Aadhaar (Last 4 Digits Only)',
  'Voter ID (Last 4-6 Chars)',
  'Driving Licence (Last 4-6 Chars)',
  'College / Work / Family ID',
];

export const WELCOME_STORAGE_KEY = 'tracehope_welcome_community';

/**
 * Public registration page for Family and Community accounts.
 * Both roles provide trust/safety verification details for moderator review.
 * New Community accounts remain in Waiting Verification until Admin approval.
 */
export default function RegisterPage() {
  const { isAuthenticated, user, register } = useAuth();
  const { saveAlertPreferences } = useCases();
  const navigate = useNavigate();

  const [role, setRole] = useState('family');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedSafety, setAcceptedSafety] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Shared trust & safety verification fields (collected for both Family & Community)
  const [phone, setPhone] = useState('');
  const [selectedCity, setSelectedCity] = useState(DEMO_CITIES[0].city);
  const [primaryArea, setPrimaryArea] = useState(DEMO_CITIES[0].areas[0]);
  const [affiliation, setAffiliation] = useState(AFFILIATIONS[0]);
  const [relationship, setRelationship] = useState(FAMILY_RELATIONSHIPS[0]);
  const [idType, setIdType] = useState(ID_TYPES[0]);
  const [idReference, setIdReference] = useState('');
  const [verificationNote, setVerificationNote] = useState('');
  const [acceptedVerification, setAcceptedVerification] = useState(false);

  const [error, setError] = useState('');

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  const activeCityObj =
    DEMO_CITIES.find((c) => c.city === selectedCity) || DEMO_CITIES[0];

  const handleCityChange = (nextCity) => {
    setSelectedCity(nextCity);
    const matched = DEMO_CITIES.find((c) => c.city === nextCity);
    if (matched && matched.areas.length > 0) {
      setPrimaryArea(matched.areas[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setError(
        `Please enter a valid 10-digit mobile number for ${role} verification.`
      );
      return;
    }

    const cleanIdRef = idReference.trim();
    if (cleanIdRef.length < 4 || cleanIdRef.length > 16) {
      setError(
        'Please enter the last 4 to 6 characters (or up to 16 chars) of your verification ID reference.'
      );
      return;
    }

    const minNoteLen = role === 'community' ? 15 : 10;
    if (verificationNote.trim().length < minNoteLen) {
      setError(
        role === 'community'
          ? 'Please describe briefly how you plan to help safely (at least 15 characters).'
          : 'Please provide a brief family contact/case context note (at least 10 characters).'
      );
      return;
    }

    if (!acceptedVerification) {
      setError(
        'Please confirm your verification details and platform safety pledge before continuing.'
      );
      return;
    }

    if (!acceptedSafety) {
      setError(
        'Please confirm that you understand TraceHope does not replace official police reporting.'
      );
      return;
    }

    const communityProfile =
      role === 'community'
        ? {
            phone: phone.trim(),
            city: selectedCity,
            primaryArea,
            affiliation,
            idType,
            idReference: cleanIdRef,
            motivation: verificationNote.trim(),
          }
        : null;

    const familyProfile =
      role === 'family'
        ? {
            phone: phone.trim(),
            city: selectedCity,
            primaryArea,
            relationship,
            idType,
            idReference: cleanIdRef,
            purpose: verificationNote.trim(),
          }
        : null;

    if (role === 'community') {
      sessionStorage.setItem(
        WELCOME_STORAGE_KEY,
        JSON.stringify({
          memberName: name.trim(),
          city: selectedCity,
          area: primaryArea,
        })
      );
    }

    const result = await register({
      name,
      email,
      password,
      role,
      communityProfile,
      familyProfile,
    });

    if (!result.ok) {
      sessionStorage.removeItem(WELCOME_STORAGE_KEY);
      setError(result.error);
      return;
    }

    if (role === 'community' && result.user?.id) {
      await saveAlertPreferences(result.user.id, {
        city: selectedCity,
        areas: [primaryArea],
      });
    }

    navigate(getDashboardPath(result.user.role), { replace: true });
  };

  return (
    <div className="min-h-[calc(100vh-74px)] bg-[#F5F7FA] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-xl">
        <section className="neo-card rounded-2xl bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#E0EDFF]">
              <UserPlus className="h-5 w-5 text-[#2563EB]" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#111111]">
                Create a TraceHope Account
              </h1>
              <p className="text-xs text-[#4B5563]">
                Choose how you want to participate
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border-2 border-[#111111] bg-[#FEE2E2] p-3.5 text-sm font-medium text-[#111111]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            {/* Role selection (Family or Community only) */}
            <fieldset>
              <legend className="text-sm font-semibold text-[#111111]">
                Select your account role
              </legend>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {PUBLIC_ROLES.map((option) => {
                  const Icon = option.icon;
                  const isSelected = role === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`cursor-pointer rounded-xl border-2 border-[#111111] p-3.5 transition-colors ${
                        isSelected
                          ? 'bg-[#E0EDFF] shadow-[3px_3px_0px_#111111]'
                          : 'bg-white hover:bg-[#F5F7FA]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={isSelected}
                        onChange={() => setRole(option.value)}
                        className="sr-only"
                      />
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-[#2563EB]" />
                        <span className="font-display text-sm font-extrabold text-[#111111]">
                          {option.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
                        {option.description}
                      </p>
                    </label>
                  );
                })}
              </div>

              <p className="mt-2 flex items-start gap-1.5 text-xs text-[#4B5563]">
                <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span>
                  Admin and Police accounts require institutional authorization and cannot be
                  self-registered.
                </span>
              </p>
            </fieldset>

            <div>
              <label
                htmlFor="register-name"
                className="block text-sm font-semibold text-[#111111]"
              >
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-semibold text-[#111111]"
              >
                Email address
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="register-password"
                  className="block text-sm font-semibold text-[#111111]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full rounded-lg border-2 border-[#111111] bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[#4B5563] hover:text-[#111111]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-confirm"
                  className="block text-sm font-semibold text-[#111111]"
                >
                  Confirm password
                </label>
                <input
                  id="register-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border-2 border-[#111111] bg-[#E0EDFF]/50 p-4 sm:p-5">
              <div className="border-b border-[#111111]/20 pb-2.5">
                <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-[#111111]">
                  <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                  {role === 'family'
                    ? 'Family Safety & Identity Verification'
                    : 'Community Safety & Trust Verification'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#374151]">
                  {role === 'family'
                    ? 'Basic family verification details help administrators & responders verify urgent cases quickly. These details are kept strictly private and are never shown publicly.'
                    : 'To keep TraceHope genuine and protect missing-person alerts from misuse, new Community accounts stay in Waiting for Admin Approval (view alerts only) until verified by an Administrator.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="verify-phone"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Mobile / Contact Number
                  </label>
                  <input
                    id="verify-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                    required
                  />
                </div>

                {role === 'family' ? (
                  <div>
                    <label
                      htmlFor="family-relationship"
                      className="block text-sm font-semibold text-[#111111]"
                    >
                      Relationship to Missing Person
                    </label>
                    <select
                      id="family-relationship"
                      value={relationship}
                      onChange={(e) => setRelationship(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                    >
                      {FAMILY_RELATIONSHIPS.map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="community-affiliation"
                      className="block text-sm font-semibold text-[#111111]"
                    >
                      Community Role / Affiliation
                    </label>
                    <select
                      id="community-affiliation"
                      value={affiliation}
                      onChange={(e) => setAffiliation(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                    >
                      {AFFILIATIONS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="verify-city"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    {role === 'family' ? 'Primary Home City' : 'Primary City (Alert Zone)'}
                  </label>
                  <select
                    id="verify-city"
                    value={selectedCity}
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
                    htmlFor="verify-area"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    Local Neighborhood / Area
                  </label>
                  <select
                    id="verify-area"
                    value={primaryArea}
                    onChange={(e) => setPrimaryArea(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  >
                    {activeCityObj.areas.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="verify-id-type"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    ID Verification Type
                  </label>
                  <select
                    id="verify-id-type"
                    value={idType}
                    onChange={(e) => setIdType(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  >
                    {ID_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="verify-id-ref"
                    className="block text-sm font-semibold text-[#111111]"
                  >
                    ID Reference (Last 4–6 Chars)
                  </label>
                  <input
                    id="verify-id-ref"
                    type="text"
                    maxLength={16}
                    value={idReference}
                    onChange={(e) => setIdReference(e.target.value)}
                    placeholder="e.g., 4821"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                    required
                  />
                  <p className="mt-1 text-[11px] text-[#4B5563]">
                    For privacy, enter only the last 4–6 characters — never a full Aadhaar number.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="verify-note"
                  className="block text-sm font-semibold text-[#111111]"
                >
                  {role === 'family'
                    ? 'Brief Family Context / Emergency Contact Note'
                    : 'Why do you want to join TraceHope?'}
                </label>
                <textarea
                  id="verify-note"
                  rows={2}
                  value={verificationNote}
                  onChange={(e) => setVerificationNote(e.target.value)}
                  placeholder={
                    role === 'family'
                      ? 'e.g., Father of missing teen, residing in Vijay Nagar, Indore.'
                      : 'e.g., I commute around Rajwada daily and want to help report verified sightings responsibly.'
                  }
                  className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  required
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#111111] bg-white p-3 text-xs leading-relaxed text-[#374151]">
                <input
                  type="checkbox"
                  checked={acceptedVerification}
                  onChange={(e) => setAcceptedVerification(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#111111]"
                />
                <span>
                  {role === 'family'
                    ? 'I confirm all family and contact details above are accurate and authorize administrators and police coordinators to review my case.'
                    : 'I confirm my details are accurate, I understand sighting submission unlocks only after Administrator verification, and I will never submit false reports.'}
                </span>
              </label>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#111111] bg-[#F5F7FA] p-3 text-xs leading-relaxed text-[#374151]">
              <input
                type="checkbox"
                checked={acceptedSafety}
                onChange={(e) => setAcceptedSafety(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#111111]"
              />
              <span>
                I understand TraceHope does not replace official police reporting and I will
                never confront or follow anyone based on an alert.
              </span>
            </label>

            <button
              type="submit"
              className="neo-btn w-full cursor-pointer rounded-lg bg-[#4D91F7] px-5 py-3 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
            >
              Create Account
            </button>
          </form>

          <p className="mt-6 border-t border-gray-200 pt-5 text-center text-sm text-[#374151]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#2563EB] underline-offset-2 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
