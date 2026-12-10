import { useState } from 'react';
import { AlertCircle, BellRing, CheckCircle2, Shield } from 'lucide-react';
import PortalLayout from '../../components/PortalLayout';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { DEMO_CITIES } from '../../data/demoAreas';
import { COMMUNITY_NAV_ITEMS } from './communityNav';

/**
 * Location-Based Alert Preferences (/community/preferences)
 * Allows manual selection of a preferred city and multiple approximate areas.
 * Never requests continuous GPS or background tracking.
 */
export default function AlertPreferencesPage() {
  const { user } = useAuth();
  const { getAlertPreferences, saveAlertPreferences } = useCases();

  const saved = getAlertPreferences(user?.id);
  const [city, setCity] = useState(saved.city || DEMO_CITIES[0].city);
  const [selectedAreas, setSelectedAreas] = useState(saved.areas || []);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const currentCityObj =
    DEMO_CITIES.find((c) => c.city === city) || DEMO_CITIES[0];

  const handleCityChange = (nextCity) => {
    setCity(nextCity);
    setSelectedAreas([]);
    setError('');
    setSuccess('');
  };

  const toggleArea = (area) => {
    setError('');
    setSuccess('');
    setSelectedAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const result = await saveAlertPreferences(user?.id, {
      city,
      areas: selectedAreas,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(
      `Alert preferences saved for ${city} (${selectedAreas.length} area${
        selectedAreas.length === 1 ? '' : 's'
      }).`
    );
  };

  return (
    <PortalLayout
      portalTitle="Area Alert Preferences"
      subtitle="Manually choose the city and approximate areas where you want to receive approved alerts."
      navItems={COMMUNITY_NAV_ITEMS}
    >
      <div className="mx-auto max-w-2xl">
        <form
          onSubmit={handleSave}
          className="rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_#111111] sm:p-7"
        >
          <div className="flex items-start gap-2.5 rounded-xl border border-[#111111] bg-[#E0EDFF] p-3.5 text-xs leading-relaxed text-[#111111]">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>
              <strong>Privacy guarantee:</strong> TraceHope uses only the areas you
              select here. Continuous GPS tracking and background location tracking are
              never used.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border-2 border-[#111111] bg-[#FEE2E2] p-3.5 text-sm font-medium text-[#111111]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border-2 border-[#111111] bg-[#D1FAE5] p-3.5 text-sm font-medium text-[#111111]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#18C784]" />
              <span>{success}</span>
            </div>
          )}

          <div className="mt-5">
            <label
              htmlFor="pref-city"
              className="block text-sm font-semibold text-[#111111]"
            >
              Preferred City
            </label>
            <select
              id="pref-city"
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

          <fieldset className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-sm font-semibold text-[#111111]">
                Select Approximate Areas in {city}
              </legend>
              <div className="flex gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedAreas(currentCityObj.areas)}
                  className="cursor-pointer text-[#2563EB] hover:underline"
                >
                  Select all
                </button>
                <span className="text-gray-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedAreas([])}
                  className="cursor-pointer text-[#4B5563] hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentCityObj.areas.map((area) => {
                const isChecked = selectedAreas.includes(area);
                return (
                  <label
                    key={area}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border-2 border-[#111111] p-3 text-sm font-medium transition-colors ${
                      isChecked
                        ? 'bg-[#E0EDFF] shadow-[2px_2px_0px_#111111]'
                        : 'bg-white hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleArea(area)}
                      className="h-4 w-4 rounded border-[#111111]"
                    />
                    <span>{area}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <button
            type="submit"
            className="neo-btn mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#4D91F7] px-6 py-3 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
          >
            <BellRing className="h-4 w-4" />
            Save Alert Preferences
          </button>
        </form>
      </div>
    </PortalLayout>
  );
}
