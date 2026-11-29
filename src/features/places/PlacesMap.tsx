import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Place, Stay } from '@/types';

function useDark() {
  const [dark, set] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const o = new MutationObserver(() => set(document.documentElement.classList.contains('dark')));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => o.disconnect();
  }, []);
  return dark;
}

function Fit({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 15 });
  }, [map, points]);
  return null;
}

// divIcon avoids Leaflet's default marker images (which break under bundlers).
const pin = (label: string, color: string) =>
  L.divIcon({ className: '', html: `<div class="map-pin" style="background:${color}">${label}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] });

export default function PlacesMap({
  center,
  places,
  stays,
  activeId,
  onSelect,
}: {
  center: { lat: number; lon: number };
  places: Place[];
  stays: Stay[];
  activeId?: string;
  onSelect?: (id: string) => void;
}) {
  const dark = useDark();
  const points = useMemo<[number, number][]>(() => [...places, ...stays].map((p) => [p.lat, p.lon]), [places, stays]);
  // CARTO basemaps now require an API key, so by default we use standard OSM tiles and
  // make them minimal with a CSS filter (.tiles-minimal). A custom provider (e.g. CARTO
  // Positron with a key, or MapTiler) can be set via VITE_MAP_TILES_URL.
  const custom = import.meta.env.VITE_MAP_TILES_URL as string | undefined;
  const tiles = custom || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  return (
    <MapContainer center={[center.lat, center.lon]} zoom={13} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer
        key={`${tiles}-${dark}`}
        url={tiles}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        className={custom ? undefined : dark ? 'tiles-minimal tiles-dark' : 'tiles-minimal'}
        maxZoom={19}
      />
      <Fit points={points} />
      {places.map((p, i) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lon]}
          icon={pin(String(i + 1), p.id === activeId ? '#05966c' : '#5446e5')}
          eventHandlers={{ click: () => onSelect?.(p.id) }}
          keyboard
          title={p.title}
        >
          <Popup>
            <strong>{p.title}</strong>
          </Popup>
        </Marker>
      ))}
      {stays.map((s) => (
        <Marker key={s.id} position={[s.lat, s.lon]} icon={pin('⌂', '#10b985')} title={s.name}>
          <Popup>
            <strong>{s.name}</strong>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
