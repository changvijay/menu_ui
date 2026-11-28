import { useEffect, useState } from 'react';
import MapPicker from '../map/MapPicker';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { haversineKm, roundKm } from '../../utils/geo';

const c = {
  border: '#E8E4DC',
  muted: '#6B6560',
  text: '#1C1917',
  accent: '#C8823A',
  accentLight: '#FDF3E7',
  green: '#2D6A4F',
  greenBg: '#EDFAF4',
  red: '#B91C1C',
  redBg: '#FEF2F2',
};

const input = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  border: `1.5px solid ${c.border}`,
  fontSize: 14,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  background: '#fff',
};

const fmtKm = (km) => `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;

/** Range banner: shared by the card and the picker. */
function RangeBadge({ distanceKm, radiusKm }) {
  if (distanceKm == null) return null;
  const ok = distanceKm <= radiusKm;
  return (
    <div
      role="status"
      style={{
        padding: '10px 12px',
        borderRadius: 8,
        fontSize: 13,
        fontWeight: 600,
        background: ok ? c.greenBg : c.redBg,
        color: ok ? c.green : c.red,
      }}
    >
      {ok
        ? `✓ We deliver here · ${fmtKm(distanceKm)} away`
        : `✕ Not under delivery range — you're ${fmtKm(distanceKm)} away, we deliver within ${fmtKm(radiusKm)}`}
    </div>
  );
}

/** Map modal: pick the point on the map, add flat/landmark + contact, save. */
function AddressPicker({ initial, onClose, onSaved }) {
  const { settings, saveAddress } = useCart();
  const { user } = useAuth();
  const [point, setPoint] = useState(
    initial ? { lat: Number(initial.latitude), lng: Number(initial.longitude) } : null
  );
  const [draft, setDraft] = useState({
    addressLine1: initial?.addressLine1 || '',
    addressLine2: initial?.addressLine2 || '',
    pincode: initial?.pincode || '',
    contactName: initial?.contactName || user?.name || '',
    phone: initial?.phone || user?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const distanceKm = point
    ? roundKm(haversineKm(settings.storeLatitude, settings.storeLongitude, point.lat, point.lng))
    : null;
  const inRange = distanceKm != null && distanceKm <= settings.deliveryRadiusKm;
  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  const save = async () => {
    setError('');
    if (!point || !draft.addressLine1) return setError('Pick your location on the map first.');
    if (!inRange) return setError('This location is outside our delivery range.');
    if (!draft.contactName.trim()) return setError('Enter a contact name.');
    const digits = draft.phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return setError('Enter a valid phone number.');
    if (draft.pincode && !/^[1-9]\d{5}$/.test(draft.pincode)) return setError('Pin code must be 6 digits.');
    setSaving(true);
    try {
      await saveAddress({ ...draft, latitude: point.lat, longitude: point.lng });
      onSaved?.();
      onClose();
    } catch (e) {
      setError(e.message || 'Could not save the address.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Delivery address"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(28,25,23,.55)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
    >
      <div
        style={{
          background: '#fff', borderRadius: 16, width: 'min(640px, 100%)', maxHeight: 'calc(100vh - 32px)',
          overflowY: 'auto', padding: 20, boxShadow: '0 20px 60px rgba(0,0,0,.25)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: c.text }}>Delivery address</h3>
          <button type="button" aria-label="Close" onClick={onClose}
            style={{ border: 'none', background: 'none', fontSize: 20, cursor: 'pointer', color: c.muted }}>✕</button>
        </div>

        <MapPicker
          value={point}
          onChange={setPoint}
          onAddress={(a) => setDraft((d) => ({ ...d, addressLine1: a.addressLine1, pincode: a.pincode || d.pincode }))}
          circle={{ lat: settings.storeLatitude, lng: settings.storeLongitude, radiusKm: settings.deliveryRadiusKm }}
          autoLocate={!initial}
          height={300}
        />

        <div style={{ marginTop: 10 }}>
          <RangeBadge distanceKm={distanceKm} radiusKm={settings.deliveryRadiusKm} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 14 }}>
          <label style={{ gridColumn: '1 / -1', fontSize: 12, fontWeight: 600, color: c.muted }}>
            Address (from map)
            <div style={{ ...input, background: '#F5F3EE', color: draft.addressLine1 ? c.text : c.muted, marginTop: 4, minHeight: 42 }}>
              {draft.addressLine1 || 'Pick a point on the map'}
            </div>
          </label>
          <label style={{ fontSize: 12, fontWeight: 600, color: c.muted }}>
            Flat / floor / landmark
            <input style={{ ...input, marginTop: 4 }} value={draft.addressLine2} onChange={set('addressLine2')} placeholder="e.g. Flat 3B, near temple" maxLength={200} />
          </label>
          <label style={{ fontSize: 12, fontWeight: 600, color: c.muted }}>
            Pin code (from map)
            <div style={{ ...input, background: '#F5F3EE', marginTop: 4, minHeight: 42 }}>{draft.pincode || '—'}</div>
          </label>
          <label style={{ fontSize: 12, fontWeight: 600, color: c.muted }}>
            Contact name
            <input style={{ ...input, marginTop: 4 }} value={draft.contactName} onChange={set('contactName')} maxLength={150} autoComplete="name" />
          </label>
          <label style={{ fontSize: 12, fontWeight: 600, color: c.muted }}>
            Phone
            <input style={{ ...input, marginTop: 4 }} type="tel" value={draft.phone} onChange={set('phone')} maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" />
          </label>
        </div>

        {error && <p role="alert" style={{ color: c.red, fontSize: 13, margin: '12px 0 0' }}>{error}</p>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <button type="button" onClick={onClose}
            style={{ padding: '10px 18px', borderRadius: 10, border: `1.5px solid ${c.border}`, background: '#fff', fontWeight: 600, cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="button" onClick={save} disabled={saving || !inRange}
            style={{
              padding: '10px 18px', borderRadius: 10, border: 'none', fontWeight: 700, cursor: saving || !inRange ? 'not-allowed' : 'pointer',
              background: c.accent, color: '#fff', opacity: saving || !inRange ? 0.5 : 1,
            }}>
            {saving ? 'Saving…' : 'Save address'}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Checkout section shown when "Delivery" is selected. */
export default function DeliveryAddress() {
  const { address, addressStatus, loadAddress, distanceKm, settings } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase', color: c.muted, marginBottom: 8 }}>
        Delivery Address *
      </div>

      {addressStatus === 'loading' && <p style={{ fontSize: 13, color: c.muted, margin: 0 }}>Loading your address…</p>}

      {addressStatus === 'error' && (
        <p style={{ fontSize: 13, color: c.red, margin: 0 }}>
          Could not load your saved address.{' '}
          <button type="button" onClick={loadAddress} style={{ border: 'none', background: 'none', color: c.accent, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
            Retry
          </button>
        </p>
      )}

      {addressStatus === 'ready' && !address && (
        <button type="button" onClick={() => setOpen(true)}
          style={{
            width: '100%', padding: 14, borderRadius: 10, border: `1.5px dashed ${c.accent}`, background: c.accentLight,
            color: c.accent, fontWeight: 700, cursor: 'pointer', fontSize: 14,
          }}>
          📍 Add delivery address on the map
        </button>
      )}

      {addressStatus === 'ready' && address && (
        <div style={{ border: `1.5px solid ${c.border}`, borderRadius: 10, padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
            <div style={{ fontSize: 13, color: c.text, lineHeight: 1.5 }}>
              <strong>{address.contactName}</strong> · {address.phone}
              <br />
              {[address.addressLine2, address.addressLine1].filter(Boolean).join(', ')}
              {address.pincode ? ` - ${address.pincode}` : ''}
            </div>
            <button type="button" onClick={() => setOpen(true)}
              style={{ border: 'none', background: 'none', color: c.accent, fontWeight: 700, cursor: 'pointer', fontSize: 13, flexShrink: 0 }}>
              Change
            </button>
          </div>
          <div style={{ marginTop: 10 }}>
            <RangeBadge distanceKm={distanceKm} radiusKm={settings.deliveryRadiusKm} />
          </div>
        </div>
      )}

      {open && <AddressPicker initial={address} onClose={() => setOpen(false)} />}
    </div>
  );
}
