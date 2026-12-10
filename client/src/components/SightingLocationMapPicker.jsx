import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CheckCircle2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { getApproximateAreaCoords } from '../data/demoAreas';

const PIN_ICON = L.divIcon({
  className: 'tracehope-sighting-pin',
  html: `
    <div style="position:relative;width:30px;height:36px;display:flex;align-items:center;justify-content:center;">
      <svg width="30" height="36" viewBox="0 0 30 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M15 2C8.373 2 3 7.373 3 14C3 22.8 15 34 15 34C15 34 27 22.8 27 14C27 7.373 21.627 2 15 2Z" fill="#E5484D" stroke="#111111" stroke-width="2.5"/>
        <circle cx="15" cy="14" r="5" fill="#FFD21F" stroke="#111111" stroke-width="2"/>
      </svg>
    </div>
  `,
  iconSize: [30, 36],
  iconAnchor: [15, 35],
  popupAnchor: [0, -32],
});

/**
 * Interactive OpenStreetMap Location Picker for Community Sighting Reports.
 * - Automatically centers on the chosen City + Approximate Area.
 * - While the user types a location/landmark, queries OpenStreetMap Nominatim,
 *   pans the map to show that area, lists fetched place suggestions, and allows
 *   clicking on the map (or dragging the pin) to confirm the private sighting spot.
 */
export default function SightingLocationMapPicker({
  city,
  approximateArea,
  locationQuery,
  selectedCoords,
  onSelectLocation,
  onClearLocation,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const areaLayerRef = useRef(null);
  const searchLayerRef = useRef(null);
  const pinMarkerRef = useRef(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const [tileError, setTileError] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState('');
  const [suggestions, setSuggestions] = useState([]);

  const areaCenter = useMemo(
    () => getApproximateAreaCoords(city, approximateArea),
    [city, approximateArea]
  );

  const placePin = useCallback((lat, lng, label) => {
    onSelectRef.current({
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      label: label || '',
    });
  }, []);

  // Initialize Leaflet map once on mount
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: areaCenter,
      zoom: 14,
      scrollWheelZoom: true,
    });

    const tileLayer = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }
    );

    tileLayer.on('tileerror', () => setTileError(true));
    tileLayer.on('load', () => setTileError(false));
    tileLayer.addTo(map);

    areaLayerRef.current = L.layerGroup().addTo(map);
    searchLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      placePin(e.latlng.lat, e.latlng.lng, `${approximateArea}, ${city}`);
    });

    mapRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        map.invalidateSize();
      });
      observer.observe(containerRef.current);
    }

    return () => {
      clearTimeout(timer);
      if (observer) observer.disconnect();
      map.remove();
      mapRef.current = null;
      pinMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update shaded area circle & fly map when City / Approximate Area changes
  useEffect(() => {
    const map = mapRef.current;
    const areaLayer = areaLayerRef.current;
    if (!map || !areaLayer) return;

    areaLayer.clearLayers();
    L.circle(areaCenter, {
      radius: 1200,
      color: '#2563EB',
      weight: 2,
      dashArray: '6 4',
      fillColor: '#4D91F7',
      fillOpacity: 0.14,
    })
      .bindTooltip(`${city} · ${approximateArea} (Approx. Zone)`)
      .addTo(areaLayer);

    if (!selectedCoords) {
      map.flyTo(areaCenter, 14, { duration: 0.7 });
    }
    setSuggestions([]);
    setSearchStatus('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaCenter, city, approximateArea]);

  // Sync the draggable sighting pin marker whenever selectedCoords changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!selectedCoords) {
      if (pinMarkerRef.current) {
        pinMarkerRef.current.remove();
        pinMarkerRef.current = null;
      }
      return;
    }

    const latLng = [selectedCoords.lat, selectedCoords.lng];
    if (!pinMarkerRef.current) {
      const marker = L.marker(latLng, {
        icon: PIN_ICON,
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        placePin(pos.lat, pos.lng, selectedCoords.label || '');
      });
      pinMarkerRef.current = marker;
    } else {
      pinMarkerRef.current.setLatLng(latLng);
    }

    pinMarkerRef.current
      .bindPopup(
        `<div style="font-size:12px;line-height:1.4;">
          <strong>Pinned Sighting Location (Private)</strong><br/>
          ${city} · ${approximateArea}<br/>
          <span>${selectedCoords.lat.toFixed(5)}, ${selectedCoords.lng.toFixed(5)}</span>
        </div>`
      )
      .openPopup();
  }, [selectedCoords, city, approximateArea, placePin]);

  // Fetch matching OpenStreetMap places as user types in the location box
  const fetchNominatimMatches = useCallback(
    async (rawQuery, signal) => {
      const clean = String(rawQuery || '').trim();
      if (clean.length < 3) {
        setSuggestions([]);
        setSearchStatus('');
        if (searchLayerRef.current) searchLayerRef.current.clearLayers();
        return;
      }

      setSearching(true);
      setSearchStatus(`Searching OpenStreetMap near ${approximateArea}, ${city}...`);

      const runSearch = async (q) => {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(
          q
        )}`;
        const res = await fetch(url, {
          signal,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error('Map search unavailable');
        return res.json();
      };

      try {
        let results = await runSearch(`${clean}, ${approximateArea}, ${city}, India`);
        if ((!results || results.length === 0) && !signal?.aborted) {
          results = await runSearch(`${clean}, ${city}, India`);
        }
        if (signal?.aborted) return;

        const mapped = (Array.isArray(results) ? results : [])
          .map((item) => ({
            id: item.place_id,
            name: item.display_name,
            shortName: String(item.display_name || '')
              .split(',')
              .slice(0, 3)
              .join(', '),
            lat: Number(item.lat),
            lng: Number(item.lon),
          }))
          .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));

        setSuggestions(mapped);

        if (searchLayerRef.current) {
          searchLayerRef.current.clearLayers();
          mapped.forEach((m) => {
            const dot = L.circleMarker([m.lat, m.lng], {
              radius: 7,
              color: '#111111',
              weight: 2,
              fillColor: '#FFD21F',
              fillOpacity: 0.95,
            }).addTo(searchLayerRef.current);
            dot.bindTooltip(`Click to pin: ${m.shortName}`);
            dot.on('click', () => {
              placePin(m.lat, m.lng, m.shortName);
              mapRef.current?.flyTo([m.lat, m.lng], 16, { duration: 0.6 });
            });
          });
        }

        if (mapped.length > 0) {
          setSearchStatus(
            `Found ${mapped.length} area match${mapped.length > 1 ? 'es' : ''} — click one below or click directly on the map to place your pin.`
          );
          if (!selectedCoords && mapRef.current) {
            mapRef.current.flyTo([mapped[0].lat, mapped[0].lng], 15, {
              duration: 0.7,
            });
          }
        } else {
          setSearchStatus(
            `Showing ${approximateArea}, ${city} on the map. No exact landmark match was found — click anywhere on the map to drop your sighting pin.`
          );
          if (!selectedCoords && mapRef.current) {
            mapRef.current.flyTo(areaCenter, 14, { duration: 0.6 });
          }
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setSearchStatus(
          `Showing ${approximateArea}, ${city} area map. Click directly on the map to place your sighting pin.`
        );
      } finally {
        if (!signal?.aborted) setSearching(false);
      }
    },
    [approximateArea, areaCenter, city, placePin, selectedCoords]
  );

  // Debounced auto-fetch while typing in Approximate Location input
  useEffect(() => {
    const clean = String(locationQuery || '').trim();
    if (clean.length < 3) {
      setSuggestions([]);
      setSearchStatus('');
      if (searchLayerRef.current) searchLayerRef.current.clearLayers();
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchNominatimMatches(clean, controller.signal);
    }, 550);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [locationQuery, fetchNominatimMatches]);

  const handleSelectSuggestion = (item) => {
    placePin(item.lat, item.lng, item.shortName);
    if (mapRef.current) {
      mapRef.current.flyTo([item.lat, item.lng], 16, { duration: 0.6 });
    }
  };

  const handlePinAreaCenter = () => {
    placePin(areaCenter[0], areaCenter[1], `${approximateArea}, ${city}`);
    if (mapRef.current) {
      mapRef.current.flyTo(areaCenter, 15, { duration: 0.6 });
    }
  };

  return (
    <div className="space-y-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#111111]">
            <MapPin className="h-4 w-4 text-[#E5484D]" />
            Select Sighting Location on OpenStreetMap
          </p>
          <p className="text-xs text-[#4B5563]">
            Typing a landmark above loads matching places here. Click anywhere on the map (or drag
            the red pin) to locate the spot privately for reviewers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {String(locationQuery || '').trim().length >= 3 && (
            <button
              type="button"
              onClick={() => fetchNominatimMatches(locationQuery)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#111111] bg-[#FFD21F] px-2.5 py-1 text-xs font-bold text-[#111111] hover:bg-[#ffe055]"
            >
              <Search className="h-3.5 w-3.5" />
              Locate Text on Map
            </button>
          )}
          <button
            type="button"
            onClick={handlePinAreaCenter}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#111111] bg-white px-2.5 py-1 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
          >
            <LocateFixed className="h-3.5 w-3.5 text-[#2563EB]" />
            Pin {approximateArea} Center
          </button>
        </div>
      </div>

      {/* Live Fetched OpenStreetMap Place Matches */}
      {(searching || searchStatus || suggestions.length > 0) && (
        <div className="space-y-2 rounded-lg border border-[#111111] bg-white p-2.5">
          {searchStatus && (
            <p className="text-xs font-medium text-[#374151]">
              {searching ? 'Searching map...' : searchStatus}
            </p>
          )}
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((item) => {
                const isActive =
                  selectedCoords &&
                  Math.abs(selectedCoords.lat - item.lat) < 0.0002 &&
                  Math.abs(selectedCoords.lng - item.lng) < 0.0002;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className={`cursor-pointer rounded-lg border border-[#111111] px-2.5 py-1 text-left text-xs font-semibold transition ${
                      isActive
                        ? 'bg-[#D1FAE5] text-[#111111]'
                        : 'bg-[#E0EDFF] text-[#111111] hover:bg-[#FFD21F]'
                    }`}
                  >
                    {item.shortName}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Interactive Leaflet Map Container */}
      <div className="relative overflow-hidden rounded-xl border-2 border-[#111111] bg-[#E0EDFF]">
        <div
          ref={containerRef}
          className="h-72 w-full cursor-crosshair sm:h-80"
          aria-label={`Interactive OpenStreetMap picker for ${approximateArea}, ${city}`}
        />
        {tileError && (
          <div className="border-t-2 border-[#111111] bg-[#FFF3BF] px-3 py-2 text-xs font-semibold text-[#111111]">
            OpenStreetMap tiles could not be loaded (network may be offline). You can still click on
            the area map or press &ldquo;Pin {approximateArea} Center&rdquo;.
          </div>
        )}
      </div>

      {/* Selected Coordinates Confirmation Strip */}
      {selectedCoords ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-[#D1FAE5] px-3 py-2 text-xs font-bold text-[#111111]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#18C784]" />
            Map Location Selected: {selectedCoords.lat.toFixed(5)},{' '}
            {selectedCoords.lng.toFixed(5)}
            {selectedCoords.label ? ` — ${selectedCoords.label}` : ''}
          </span>
          <button
            type="button"
            onClick={onClearLocation}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#111111] bg-white px-2 py-0.5 text-[11px] font-bold hover:bg-[#FEE2E2]"
          >
            <X className="h-3 w-3" />
            Clear Pin
          </button>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#111111] bg-[#FFF3BF] px-3 py-2 text-xs font-semibold text-[#111111]">
          Required step: Click on the map above, select a fetched place match, or click &ldquo;Pin{' '}
          {approximateArea} Center&rdquo; to confirm the sighting location.
        </div>
      )}
    </div>
  );
}
