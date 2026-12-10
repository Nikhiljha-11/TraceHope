import { ExternalLink, MapPin } from 'lucide-react';
import { parseLandmarkNote } from '../data/demoAreas';

/**
 * Renders a sighting's city/area, typed landmark text, and a clickable
 * OpenStreetMap link badge when the reporter dropped a private map pin.
 */
export default function SightingPinInfo({ city, approximateArea, landmarkNote }) {
  const { text, coords } = parseLandmarkNote(landmarkNote);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#374151]">
      <span className="inline-flex items-center gap-1">
        <MapPin className="h-3.5 w-3.5 text-[#111111]" />
        {city} · {approximateArea}
        {text ? ` (${text})` : ''}
      </span>

      {coords && (
        <a
          href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=16/${coords.lat}/${coords.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-[#111111] bg-[#E0EDFF] px-2 py-0.5 text-[11px] font-bold text-[#111111] hover:bg-[#FFD21F]"
        >
          Map Pin: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}
