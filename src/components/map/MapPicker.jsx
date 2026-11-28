import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { reverseGeocode, searchPlaces, getCurrentPosition } from '../../utils/geo';

// Leaflet's default icon paths break under bundlers; point them at the bundled assets.
const pinIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const storeIcon = L.divIcon({
  className: '',
  html: '<div style="font-size:22px;line-height:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))">🏪</div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const CHENNAI = { lat: 13.0827, lng: 80.2707 };

const btn = {
  padding: '8px 14px',
  borderRadius: 10,
  border: '1.5px solid #E4DDD2',
  background: '#fff',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

/**
 * Map location picker (OpenStreetMap + Leaflet).
 * - value / onChange: the picked point {lat, lng}
 * - onAddress: called with { addressLine1, pincode, latitude, longitude } after the point is reverse-geocoded
 * - circle: optional { lat, lng, radiusKm } drawn in red (the delivery range), with a store marker
 * - fitCircle: zoom to the whole circle whenever the radius changes (admin editing the range)
 */
export default function MapPicker({ value, onChange, onAddress, circle, height = 320, showStore = true, autoLocate = false, fitCircle = false }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const storeRef = useRef(null);
  const cbRef = useRef({ onChange, onAddress });
  const geoReq = useRef(0);
  const geoTimer = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  cbRef.current = { onChange, onAddress };

  // Reverse-geocode a point (debounced, latest wins)
  const lookup = (lat, lng, delay = 800) => {
    if (!cbRef.current.onAddress) return;
    clearTimeout(geoTimer.current);
    const id = ++geoReq.current;
    geoTimer.current = setTimeout(async () => {
      setBusy('Finding address…');
      try {
        const addr = await reverseGeocode(lat, lng);
        if (id === geoReq.current) cbRef.current.onAddress?.({ ...addr, latitude: lat, longitude: lng });
        if (id === geoReq.current) setError('');
      } catch (e) {
        if (id === geoReq.current) setError(e.message);
      } finally {
        if (id === geoReq.current) setBusy('');
      }
    }, delay);
  };

  const pick = (lat, lng, { geocode = true, pan = false } = {}) => {
    const p = { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
    cbRef.current.onChange?.(p);
    if (pan) mapRef.current?.setView([p.lat, p.lng], Math.max(mapRef.current.getZoom(), 16));
    if (geocode) lookup(p.lat, p.lng);
  };

  // Create the map once
  useEffect(() => {
    const start = value || (circle && { lat: circle.lat, lng: circle.lng }) || CHENNAI;
    const map = L.map(elRef.current, { scrollWheelZoom: true }).setView([start.lat, start.lng], value ? 16 : 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    map.on('click', (e) => pick(e.latlng.lat, e.latlng.lng));
    mapRef.current = map;
    // Maps inside modals/tabs need a size recalculation once visible
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => {
      clearTimeout(t);
      clearTimeout(geoTimer.current);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
      storeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draggable marker follows `value`
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      markerRef.current = L.marker([value.lat, value.lng], { draggable: true, icon: pinIcon }).addTo(map);
      markerRef.current.on('dragend', () => {
        const ll = markerRef.current.getLatLng();
        pick(ll.lat, ll.lng);
      });
    } else {
      markerRef.current.setLatLng([value.lat, value.lng]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng]);

  // Red delivery-range circle (+ store marker)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    circleRef.current?.remove();
    storeRef.current?.remove();
    circleRef.current = null;
    storeRef.current = null;
    if (circle && Number.isFinite(circle.lat) && Number.isFinite(circle.lng)) {
      if (circle.radiusKm > 0) {
        circleRef.current = L.circle([circle.lat, circle.lng], {
          radius: circle.radiusKm * 1000,
          color: '#DC2626',
          weight: 2,
          fillColor: '#DC2626',
          fillOpacity: 0.08,
          interactive: false,
        }).addTo(map);
      }
      if (showStore) {
        storeRef.current = L.marker([circle.lat, circle.lng], { icon: storeIcon, interactive: false, keyboard: false }).addTo(map);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circle?.lat, circle?.lng, circle?.radiusKm, showStore]);

  // Fit the whole range in view when it changes size (admin editing the radius)
  useEffect(() => {
    if (fitCircle && circleRef.current && mapRef.current) {
      mapRef.current.fitBounds(circleRef.current.getBounds(), { padding: [20, 20], maxZoom: 16 });
    }
  }, [circle?.radiusKm, fitCircle]);

  useEffect(() => {
    if (autoLocate && !value) locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function locate() {
    setError('');
    setBusy('Getting your location…');
    try {
      const p = await getCurrentPosition();
      pick(p.lat, p.lng, { pan: true });
    } catch (e) {
      setError(e.message);
      setBusy('');
    }
  }

  const runSearch = async (e) => {
    e?.preventDefault();
    if (query.trim().length < 3) {
      setError('Type at least 3 letters to search');
      return;
    }
    setError('');
    setBusy('Searching…');
    try {
      const near = circle ? { lat: circle.lat, lng: circle.lng } : value;
      const found = await searchPlaces(query, near);
      setResults(found);
      if (!found.length) setError('No places found. Try a nearby landmark or area name.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const choose = (r) => {
    setResults([]);
    setQuery('');
    pick(r.latitude, r.longitude, { geocode: false, pan: true });
    cbRef.current.onAddress?.(r);
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8, position: 'relative' }}>
        <button type="button" style={{ ...btn, background: '#0F2922', color: '#FAF6F0', borderColor: '#0F2922' }} onClick={locate}>
          📍 Use my current location
        </button>
        <form onSubmit={runSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 220 }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search area, street or landmark"
            aria-label="Search location"
            style={{ flex: 1, minWidth: 0, padding: '8px 12px', borderRadius: 10, border: '1.5px solid #E4DDD2', fontSize: 13 }}
          />
          <button type="submit" style={btn}>Search</button>
        </form>
        {results.length > 0 && (
          <ul
            style={{
              position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000, listStyle: 'none', margin: '4px 0 0', padding: 4,
              background: '#fff', border: '1px solid #E4DDD2', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,.12)',
            }}
          >
            {results.map((r, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => choose(r)}
                  style={{ width: '100%', textAlign: 'left', padding: '8px 10px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, borderRadius: 8 }}
                >
                  {r.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div ref={elRef} style={{ height, borderRadius: 12, border: '1px solid #E4DDD2', overflow: 'hidden', zIndex: 0 }} />
      <p style={{ fontSize: 12, margin: '6px 0 0', minHeight: 16, color: error ? '#B91C1C' : '#6B6459' }}>
        {error || busy || (value ? 'Drag the pin or tap the map to adjust.' : 'Tap the map to drop a pin.')}
      </p>
    </div>
  );
}
