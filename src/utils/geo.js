// Geo helpers for delivery: straight-line distance + OpenStreetMap (Nominatim) lookups.
// Nominatim usage policy: max 1 request/second, no per-keystroke autocomplete, show attribution.
// https://operations.osmfoundation.org/policies/nominatim/

const NOMINATIM = 'https://nominatim.openstreetmap.org';

/** Great-circle distance in km. Mirrors GeoDistance.HaversineKm in the backend. */
export const haversineKm = (lat1, lng1, lat2, lng2) => {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(a)));
};

/** Same rounding as the server (2 decimals, half away from zero). */
export const roundKm = (km) => Math.round((km + Number.EPSILON) * 100) / 100;

// Serialise requests so we never exceed 1 req/s.
let lastCall = 0;
const throttled = async (url) => {
  const wait = Math.max(0, lastCall + 1100 - Date.now());
  lastCall = Date.now() + wait;
  if (wait) await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Map lookup failed (HTTP ${res.status})`);
  return res.json();
};

/** Turns a Nominatim result into our address fields. */
const toAddress = (r) => {
  const a = r?.address || {};
  const street = [a.house_number, a.road].filter(Boolean).join(' ');
  const parts = [
    a.building || a.amenity,
    street,
    a.neighbourhood || a.suburb || a.quarter,
    a.city || a.town || a.village || a.county,
    a.state,
  ].filter(Boolean);
  const pincode = (a.postcode || '').replace(/\s/g, '');
  return {
    addressLine1: [...new Set(parts)].join(', ') || r?.display_name || '',
    pincode: /^\d{6}$/.test(pincode) ? pincode : '',
    latitude: Number(r?.lat),
    longitude: Number(r?.lon),
    label: r?.display_name || '',
  };
};

export const reverseGeocode = async (lat, lng) => {
  const r = await throttled(
    `${NOMINATIM}/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${lat}&lon=${lng}&accept-language=en`
  );
  if (r?.error) throw new Error('No address found at this point');
  return toAddress(r);
};

/** Search by text (call on submit only, never per keystroke). Biased towards `near` when given. */
export const searchPlaces = async (query, near) => {
  const q = encodeURIComponent(query.trim());
  let url = `${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=5&accept-language=en&q=${q}`;
  if (near) {
    const d = 0.5; // ~50 km box, preferred but not enforced
    url += `&viewbox=${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`;
  }
  const results = await throttled(url);
  return (Array.isArray(results) ? results : []).map(toAddress);
};

/** Browser GPS as a promise with friendly error messages. */
export const getCurrentPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not available in this browser. Search for your area instead.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (err) => {
        const messages = {
          1: 'Location permission was denied. Allow location for this site, or search for your area instead.',
          2: 'Your location could not be found. Search for your area instead.',
          3: 'Finding your location took too long. Try again or search for your area.',
        };
        reject(new Error(messages[err.code] || 'Could not get your location.'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  });

// Google Maps universal URL: opens the Maps app on phones, the website on desktop.
export const googleMapsLink = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
