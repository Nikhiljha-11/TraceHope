/**
 * Manually configured Indian cities and approximate areas for TraceHope.
 * Coordinates represent broad neighborhood centers (never exact home addresses).
 */
export const DEMO_CITIES = [
  {
    city: 'Indore',
    center: [22.7196, 75.8577],
    areas: ['Vijay Nagar', 'Palasia', 'Rajwada', 'Bhawarkua', 'Rau'],
    areaCoordinates: {
      'Vijay Nagar': [22.7533, 75.8937],
      Palasia: [22.7244, 75.8839],
      Rajwada: [22.7186, 75.8548],
      Bhawarkua: [22.6927, 75.8676],
      Rau: [22.6396, 75.8118],
    },
  },
  {
    city: 'Delhi',
    center: [28.6139, 77.209],
    areas: [
      'Connaught Place',
      'Karol Bagh',
      'Dwarka',
      'Rohini',
      'Lajpat Nagar',
    ],
    areaCoordinates: {
      'Connaught Place': [28.6315, 77.2167],
      'Karol Bagh': [28.6519, 77.1905],
      Dwarka: [28.5921, 77.046],
      Rohini: [28.7495, 77.0565],
      'Lajpat Nagar': [28.5677, 77.2433],
    },
  },
  {
    city: 'Mumbai',
    center: [19.076, 72.8777],
    areas: ['Andheri West', 'Bandra', 'Dadar', 'Borivali', 'Powai'],
    areaCoordinates: {
      'Andheri West': [19.1197, 72.8464],
      Bandra: [19.0596, 72.8295],
      Dadar: [19.0178, 72.8478],
      Borivali: [19.2307, 72.8567],
      Powai: [19.1176, 72.906],
    },
  },
];

export function getApproximateAreaCoords(cityName, areaName) {
  const cityObj = DEMO_CITIES.find((c) => c.city === cityName) || DEMO_CITIES[0];
  return cityObj.areaCoordinates[areaName] || cityObj.center;
}

/**
 * Formats a typed landmark description together with a private map pin coordinate
 * tag (`[Map: lat, lng]`) within the 255-character Sighting.landmarkNote column.
 */
export function formatLandmarkWithCoords(landmarkNote, coords) {
  const cleanNote = String(landmarkNote || '').trim();
  if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') {
    return cleanNote.slice(0, 255);
  }
  const tag = `[Map: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}]`;
  if (!cleanNote) return tag;
  const maxPrefix = Math.max(0, 255 - tag.length - 1);
  const trimmedPrefix = cleanNote.slice(0, maxPrefix).trim();
  return trimmedPrefix ? `${trimmedPrefix} ${tag}` : tag;
}

/**
 * Extracts readable landmark text and optional pinned coordinates from `landmarkNote`.
 */
export function parseLandmarkNote(rawNote) {
  const text = String(rawNote || '').trim();
  if (!text) return { text: '', coords: null };
  const match = text.match(/\[Map:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]$/);
  if (!match) return { text, coords: null };
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  const cleanText = text.slice(0, match.index).trim();
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { text: cleanText || text, coords: null };
  }
  return { text: cleanText, coords: { lat, lng } };
}
