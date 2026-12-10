import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DEMO_CITIES, getApproximateAreaCoords } from '../data/demoAreas';

/**
 * Interactive OpenStreetMap + Leaflet viewer showing approximate neighborhood alert zones
 * for Indian cities (Indore, Delhi, Mumbai). Uses vector circles/markers only (no exact addresses).
 */
export default function ApproximateAreaMap({
  alerts = [],
  selectedCity,
  focusedAlert = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersByIdRef = useRef({});
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    setTileError(false);

    const fallbackCity =
      DEMO_CITIES.find((c) => c.city === selectedCity) || DEMO_CITIES[0];
    const initialCenter =
      alerts.length > 0
        ? getApproximateAreaCoords(alerts[0].city, alerts[0].approximateArea)
        : fallbackCity.center;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
    });
    mapRef.current = map;

    const tileLayer = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }
    );

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });
    tileLayer.addTo(map);

    const bounds = [];
    const layerMap = {};

    alerts.forEach((alert) => {
      const coords = getApproximateAreaCoords(alert.city, alert.approximateArea);
      bounds.push(coords);

      const fillColor = alert.isMinor ? '#FFD21F' : '#4D91F7';

      const circle = L.circle(coords, {
        radius: 1200,
        color: '#111111',
        weight: 2,
        fillColor,
        fillOpacity: 0.3,
      }).addTo(map);

      const centerDot = L.circleMarker(coords, {
        radius: 7,
        color: '#111111',
        weight: 2,
        fillColor,
        fillOpacity: 1,
      }).addTo(map);

      const popupDiv = document.createElement('div');
      popupDiv.className = 'text-xs leading-snug';

      const titleEl = document.createElement('strong');
      titleEl.textContent = `${alert.id} · ${alert.personName} (Age ${alert.age})`;
      popupDiv.appendChild(titleEl);
      popupDiv.appendChild(document.createElement('br'));

      const areaEl = document.createElement('span');
      areaEl.textContent = `${alert.city} · ${alert.approximateArea}`;
      popupDiv.appendChild(areaEl);
      popupDiv.appendChild(document.createElement('br'));

      const statusEl = document.createElement('span');
      statusEl.textContent = `Status: ${alert.status}`;
      popupDiv.appendChild(statusEl);

      circle.bindPopup(popupDiv);
      centerDot.bindPopup(popupDiv);
      layerMap[alert.id] = { coords, marker: centerDot };
    });

    layersByIdRef.current = layerMap;

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    }

    // Ensure tiles render cleanly after lazy route/layout paint
    const invalidateTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      clearTimeout(invalidateTimer);
      if (resizeObserver) resizeObserver.disconnect();
      mapRef.current = null;
      layersByIdRef.current = {};
      map.remove();
    };
  }, [alerts, selectedCity]);

  useEffect(() => {
    if (!focusedAlert || !mapRef.current) return;
    const entry = layersByIdRef.current[focusedAlert.id];
    const coords =
      entry?.coords ||
      getApproximateAreaCoords(focusedAlert.city, focusedAlert.approximateArea);
    mapRef.current.flyTo(coords, 14, { duration: 0.7 });
    if (entry?.marker) {
      entry.marker.openPopup();
    }
  }, [focusedAlert]);

  const handleJumpToCity = (cityObj) => {
    if (!mapRef.current) return;
    mapRef.current.flyTo(cityObj.center, 12, { duration: 0.7 });
  };

  const handleFitAllAlerts = () => {
    if (!mapRef.current) return;
    if (alerts.length === 0) {
      mapRef.current.flyTo([23.5, 78.9], 5, { duration: 0.7 });
      return;
    }
    const coordsList = alerts.map((a) =>
      getApproximateAreaCoords(a.city, a.approximateArea)
    );
    if (coordsList.length === 1) {
      mapRef.current.flyTo(coordsList[0], 13, { duration: 0.7 });
    } else {
      mapRef.current.fitBounds(coordsList, { padding: [40, 40], maxZoom: 13 });
    }
  };

  return (
    <div className="space-y-3">
      {/* Interactive Map City Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#4B5563]">Jump to city:</span>
          {DEMO_CITIES.map((cityObj) => (
            <button
              key={cityObj.city}
              type="button"
              onClick={() => handleJumpToCity(cityObj)}
              className="cursor-pointer rounded-lg border-2 border-[#111111] bg-[#F5F7FA] px-3 py-1 text-xs font-bold text-[#111111] transition-colors hover:bg-[#E0EDFF]"
            >
              {cityObj.city}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleFitAllAlerts}
          className="cursor-pointer rounded-lg border-2 border-[#111111] bg-[#FFD21F] px-3 py-1 text-xs font-bold text-[#111111] hover:opacity-90"
        >
          Fit Active Alerts ({alerts.length})
        </button>
      </div>

      <div
        ref={containerRef}
        aria-label="Approximate alert area map"
        className="relative z-0 h-80 w-full overflow-hidden rounded-xl border-2 border-[#111111] bg-[#E0EDFF] sm:h-96"
      />

      {tileError && (
        <p className="rounded-lg border border-[#111111] bg-[#FFF3BF] px-3 py-2 text-xs font-medium text-[#111111]">
          OpenStreetMap tiles could not load right now (check internet access or ad/tracker
          blocking on tile.openstreetmap.org). Area markers remain active on the map.
        </p>
      )}

      <p className="text-xs text-[#4B5563]">
        Map circles show approximate neighborhood areas in Indore, Delhi, and Mumbai
        only—exact addresses and live user GPS locations are never tracked or displayed.
      </p>
    </div>
  );
}
