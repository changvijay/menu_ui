import { useState, useEffect, useMemo } from 'react';
import { tenantApi, tenantSettingsApi, paymentsApi, DEFAULT_TENANT_SETTINGS } from '../../services/apiService';
import { defaultRestaurant, ABOUT_ICON_NAMES } from '../About';
import { ToastContainer } from '../../components/admin/shared/Toast';
import MapPicker from '../../components/map/MapPicker';

const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=DM+Sans:wght@300;400;500;600;700&display=swap');

  .uad-page { font-family: 'DM Sans', sans-serif; background: #FDFCF9; min-height: 100vh; padding: 28px 32px; }
  @media (max-width: 640px) { .uad-page { padding: 20px 16px; } }
  .uad-title { font-family: 'Fraunces', serif; letter-spacing: -.5px; }

  .uad-card {
    background: #ffffff; border: 1px solid #E4DDD2; border-radius: 16px; padding: 24px;
    box-shadow: 0 1px 3px rgba(28,26,23,.04), 0 4px 16px rgba(28,26,23,.04);
    margin-bottom: 20px;
  }
  @media (max-width: 640px) { .uad-card { padding: 16px; } }
  .uad-card-title { font-family: 'Fraunces', serif; font-size: 1.2rem; margin: 0 0 4px; color: #0F2922; }
  .uad-card-sub { font-size: .8rem; color: #6B6459; margin: 0 0 18px; }

  .uad-tab-btn { padding: 10px 18px; border-radius: 99px; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease; border: 1px solid transparent; }
  .uad-tab-btn.active { background: #0F2922; color: #FAF6F0; box-shadow: 0 4px 12px rgba(15,41,34,0.2); }
  .uad-tab-btn.inactive { background: #F5F0E8; color: #5B5A4E; border-color: #E4DDD2; }
  .uad-tab-btn.inactive:hover { background: #EAE3D7; color: #1C1A17; }

  .uad-label { display: block; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #C97B2B; margin-bottom: 6px; }
  .uad-hint { font-size: .72rem; color: #8A8275; margin-top: 4px; }

  .uad-input, .uad-textarea, .uad-select {
    width: 100%; padding: 10px 14px; background: #ffffff; border: 1.5px solid #E4DDD2; border-radius: 10px;
    font-family: 'DM Sans', sans-serif; font-size: 0.875rem; color: #1C1A17; outline: none;
    transition: border-color 0.15s, box-shadow 0.15s; box-sizing: border-box;
  }
  .uad-textarea { resize: vertical; }
  .uad-input:focus, .uad-textarea:focus, .uad-select:focus { border-color: #C97B2B; box-shadow: 0 0 0 3px rgba(201,123,43,0.12); }

  .uad-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
  .uad-full { grid-column: 1 / -1; }

  .uad-item { background: #F9F6F0; border: 1px solid #E4DDD2; border-radius: 12px; padding: 16px; margin-bottom: 12px; }
  .uad-item-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
  .uad-item-title { font-weight: 700; font-size: .85rem; color: #1C1A17; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .uad-icon-btn {
    border: 1px solid #E4DDD2; background: #fff; border-radius: 8px; width: 30px; height: 30px;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: .8rem; color: #5B5A4E;
  }
  .uad-icon-btn:hover:not(:disabled) { background: #F5F0E8; }
  .uad-icon-btn:disabled { opacity: .35; cursor: not-allowed; }
  .uad-icon-btn.danger { color: #A63A2C; }
  .uad-icon-btn.danger:hover { background: #FBEAE7; border-color: #E9B8B0; }

  .uad-add-btn {
    width: 100%; padding: 11px; border: 1.5px dashed #C9BFAE; border-radius: 12px; background: transparent;
    color: #0F2922; font-weight: 600; font-size: .85rem; cursor: pointer; font-family: 'DM Sans', sans-serif;
  }
  .uad-add-btn:hover { background: #F5F0E8; border-color: #C97B2B; }

  .uad-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .uad-chip { display: inline-flex; align-items: center; gap: 6px; background: #0F2922; color: #FAF6F0; padding: 5px 6px 5px 12px; border-radius: 99px; font-size: .8rem; }
  .uad-chip button { background: rgba(255,255,255,.15); border: none; color: inherit; width: 20px; height: 20px; border-radius: 99px; cursor: pointer; line-height: 1; }

  .uad-btn-primary {
    background: linear-gradient(135deg, #0F2922, #1E4338); color: #FAF6F0; border: none; border-radius: 12px;
    padding: 12px 28px; font-family: 'DM Sans', sans-serif; font-weight: 700; font-size: 0.9rem; cursor: pointer;
    box-shadow: 0 4px 14px rgba(15,41,34,0.3); transition: transform 0.15s, box-shadow 0.15s;
    display: inline-flex; align-items: center; gap: 8px;
  }
  .uad-btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(15,41,34,0.4); }
  .uad-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  .uad-btn-secondary {
    padding: 10px 20px; border-radius: 10px; border: 1.5px solid #E4DDD2; background: #F5F0E8; color: #1C1A17;
    font-weight: 600; font-size: .85rem; cursor: pointer; font-family: 'DM Sans', sans-serif;
  }
  .uad-btn-secondary:disabled { opacity: .6; cursor: not-allowed; }
  .uad-dirty { font-size: .75rem; font-weight: 700; color: #A63A2C; background: #FBEAE7; padding: 4px 10px; border-radius: 99px; }
`;

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const SOCIAL_KEYS = ['instagram', 'facebook', 'youtube', 'twitter', 'linkedin'];
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TABS = [
  { key: 'general', label: '📌 Basic Info' },
  { key: 'story', label: '📖 Story & Highlights' },
  { key: 'testimonials', label: '💬 Testimonials' },
  { key: 'stats', label: '📊 Stats' },
  { key: 'awards', label: '🏆 Awards & Events' },
  { key: 'offers', label: '🎁 Offers & Loyalty' },
  { key: 'contact', label: '📞 Contact & Hours' },
  { key: 'gst', label: '🧾 GST & Delivery' },
  { key: 'payments', label: '💳 Payments' },
];

const PAYMENT_MODE_OPTIONS = [
  { value: 'counter', label: '💵 Pay at counter / on delivery' },
  { value: 'online', label: '💳 Pay online (Razorpay)' },
];
const RZP_KEY_RE = /^rzp_(test|live)_[A-Za-z0-9]{8,40}$/;
const EMPTY_GATEWAY = { configured: false, enabled: false, keyId: '', hasSecret: false, hasWebhookSecret: false, mode: '', webhookUrl: '' };
const gatewayDraftFrom = (g) => ({ enabled: !!g.enabled, keyId: g.keyId || '', keySecret: '', webhookSecret: '', clearWebhookSecret: false });

/** Mirrors RazorpayService.SaveGatewayAsync checks. */
const validateGateway = (draft, gateway) => {
  const keyId = draft.keyId.trim();
  if (!keyId && !draft.enabled && !gateway.configured) return null; // nothing to save
  if (!RZP_KEY_RE.test(keyId)) return 'Razorpay Key ID must look like rzp_test_… or rzp_live_…';
  if (!draft.keySecret.trim() && (!gateway.configured || gateway.keyId !== keyId)) return 'Enter the Razorpay Key Secret for this Key ID';
  return null;
};

// onlinePaymentReady is computed by the server, so it never counts as an unsaved edit.
const settingsKey = (s) => JSON.stringify({ ...s, onlinePaymentReady: undefined });

const SERVICE_TYPE_OPTIONS = [
  { value: 'dinein', label: '🪑 Dine In' },
  { value: 'takeaway', label: '📦 Takeaway' },
  { value: 'delivery', label: '🛵 Delivery' },
];
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Mirrors OperationsService.ValidateSettings on the backend. */
const validateSettings = (s) => {
  const gst = Number(s.gstPercent);
  if (s.gstPercent === '' || Number.isNaN(gst)) return 'GST % must be a number';
  if (gst < 0 || gst > 28) return 'GST % must be between 0 and 28';
  if (Math.round(gst * 100) / 100 !== gst) return 'GST % can have at most 2 decimal places';
  if (s.gstin && !GSTIN_RE.test(s.gstin)) return 'GSTIN must be a valid 15-character GST number (e.g. 33ABCDE1234F1Z5)';
  if (!s.serviceTypes.length) return 'Select at least one service type';
  if (!s.paymentModes?.length) return 'Select at least one payment option';
  if (s.serviceTypes.includes('delivery')) {
    if (s.storeLatitude == null || s.storeLongitude == null) return 'Pick the restaurant location on the map to allow delivery';
    const radius = Number(s.deliveryRadiusKm);
    if (s.deliveryRadiusKm === '' || !(radius > 0) || radius > 50) return 'Delivery radius must be between 0.1 and 50 km';
  }
  const fee = Number(s.deliveryFee);
  if (s.deliveryFee === '' || Number.isNaN(fee) || fee < 0) return 'Delivery fee must be 0 or more';
  if (s.freeDeliveryAbove != null && (Number.isNaN(Number(s.freeDeliveryAbove)) || Number(s.freeDeliveryAbove) < 0))
    return 'Free delivery amount must be 0 or more (leave empty for never)';
  return null;
};

// ── Data helpers ──────────────────────────────────────────────

/** Immutably set `value` at `path` (array of keys/indices). */
const setIn = (obj, path, value) => {
  if (path.length === 0) return value;
  const [key, ...rest] = path;
  const base = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  base[key] = setIn(base[key], rest, value);
  return base;
};

const getIn = (obj, path) => path.reduce((o, k) => (o == null ? undefined : o[k]), obj);

/**
 * Make details pure JSON and complete: icons become string names, missing
 * sections are filled from the default template, unknown keys are kept.
 */
const normalizeDetails = (raw) => {
  const d = raw && typeof raw === 'object' ? raw : {};
  const def = defaultRestaurant;
  const iconName = (icon, idx) =>
    typeof icon === 'string' && ABOUT_ICON_NAMES.includes(icon) ? icon : ABOUT_ICON_NAMES[idx % 6];

  const about = { ...def.about, ...(d.about || {}) };
  const contact = d.contact || {};

  const result = {
    ...def,
    ...d,
    about: {
      ...about,
      whyChooseUs: (about.whyChooseUs || []).map((w, i) => ({ text: '', desc: '', ...w, icon: iconName(w?.icon, i) })),
      timeline: about.timeline || [],
      testimonials: about.testimonials || [],
    },
    statistics: { ...def.statistics, ...(d.statistics || {}) },
    awards: d.awards ?? def.awards,
    deliveryPartners: d.deliveryPartners ?? def.deliveryPartners,
    events: d.events ?? def.events,
    loyaltyProgram: (d.loyaltyProgram ?? def.loyaltyProgram).map((p) => ({ ...p, benefits: p?.benefits || [] })),
    specialOffers: d.specialOffers ?? def.specialOffers,
    contact: {
      ...def.contact,
      ...contact,
      address: { ...def.contact.address, ...(contact.address || {}) },
      location: { ...def.contact.location, ...(contact.location || {}) },
      workingHours: { ...def.contact.workingHours, ...(contact.workingHours || {}) },
      socialMedia: { ...def.contact.socialMedia, ...(contact.socialMedia || {}) },
    },
  };
  // Round-trip guarantees no functions / React components remain.
  return JSON.parse(JSON.stringify(result));
};

const parseDetails = (rawDetails) => {
  if (!rawDetails) return null;
  if (typeof rawDetails === 'object') return rawDetails;
  let str = rawDetails.trim();
  // Stored value is often a JSON string wrapped in quotes (double-encoded).
  for (let i = 0; i < 2 && typeof str === 'string'; i++) {
    try {
      str = JSON.parse(str);
    } catch {
      break;
    }
  }
  return typeof str === 'object' ? str : null;
};

const NUMBER_FIELDS = [
  ['foundedYear'],
  ['statistics', 'customerRating'], ['statistics', 'reviewCount'], ['statistics', 'yearsOfExperience'],
  ['statistics', 'menuItems'], ['statistics', 'averagePreparationTime'], ['statistics', 'averageDeliveryTime'],
  ['statistics', 'repeatCustomers'], ['statistics', 'branches'],
  ['contact', 'location', 'latitude'], ['contact', 'location', 'longitude'],
];

/** Returns { tab, message } for the first problem, or null if valid. */
const validate = (d) => {
  const err = (tab, message) => ({ tab, message });
  if (!d.name?.trim()) return err('general', 'Restaurant name is required');
  for (const p of NUMBER_FIELDS) {
    const v = getIn(d, p);
    if (v === '' || v == null || Number.isNaN(Number(v))) {
      return err(p[0] === 'contact' ? 'contact' : p[0] === 'statistics' ? 'stats' : 'general', `"${p[p.length - 1]}" must be a number`);
    }
  }
  const s = d.statistics;
  if (s.customerRating < 0 || s.customerRating > 5) return err('stats', 'Customer rating must be between 0 and 5');
  if (s.repeatCustomers < 0 || s.repeatCustomers > 100) return err('stats', 'Repeat customers must be between 0 and 100%');
  const { latitude, longitude } = d.contact.location;
  if (latitude < -90 || latitude > 90) return err('contact', 'Latitude must be between -90 and 90');
  if (longitude < -180 || longitude > 180) return err('contact', 'Longitude must be between -180 and 180');
  if (d.contact.email && !EMAIL_RE.test(d.contact.email)) return err('contact', 'Email address is not valid');
  for (const [i, p] of d.loyaltyProgram.entries()) {
    if (p.colorCode && !HEX_RE.test(p.colorCode)) return err('offers', `Loyalty tier ${i + 1}: colour must be a hex code like #0F2922`);
  }
  for (const [i, e] of d.events.entries()) {
    if (e.price !== '' && Number.isNaN(Number(e.price))) return err('awards', `Event ${i + 1}: price must be a number`);
    if (e.startDate && e.endDate && e.endDate < e.startDate) return err('awards', `Event ${i + 1}: end date is before start date`);
  }
  const codes = d.specialOffers.map((o) => o.code?.trim().toUpperCase()).filter(Boolean);
  if (new Set(codes).size !== codes.length) return err('offers', 'Coupon codes must be unique');
  return null;
};

/** Coerce number fields so the public page never receives strings. */
const finalize = (d) => {
  let out = d;
  for (const p of NUMBER_FIELDS) out = setIn(out, p, Number(getIn(out, p)));
  out = setIn(out, ['events'], out.events.map((e) => ({ ...e, price: e.price === '' ? 0 : Number(e.price) })));
  out = setIn(out, ['about', 'testimonials'], out.about.testimonials.map((t) => ({ ...t, rating: Number(t.rating) || 5 })));
  return out;
};

// ── Small form building blocks ─────────────────────────────────

const Field = ({ label, hint, value, onChange, type = 'text', full, rows, ...rest }) => (
  <div className={full ? 'uad-full' : undefined}>
    <label className="uad-label">{label}</label>
    {rows ? (
      <textarea rows={rows} className="uad-textarea" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
    ) : (
      <input
        type={type}
        className="uad-input"
        value={value ?? ''}
        onChange={(e) => onChange(type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value)}
        {...rest}
      />
    )}
    {hint && <p className="uad-hint">{hint}</p>}
  </div>
);

const Card = ({ title, sub, children }) => (
  <div className="uad-card">
    <h3 className="uad-card-title">{title}</h3>
    {sub ? <p className="uad-card-sub">{sub}</p> : <div style={{ height: 14 }} />}
    {children}
  </div>
);

/** Editable list of objects with add / remove / reorder. */
const ListEditor = ({ items, onChange, newItem, itemLabel, addLabel, renderItem }) => {
  const list = items || [];
  const move = (from, to) => {
    const next = [...list];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
  };
  return (
    <div>
      {list.map((item, idx) => (
        <div key={idx} className="uad-item">
          <div className="uad-item-head">
            <span className="uad-item-title">{itemLabel(item, idx)}</span>
            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
              <button type="button" className="uad-icon-btn" title="Move up" disabled={idx === 0} onClick={() => move(idx, idx - 1)}>▲</button>
              <button type="button" className="uad-icon-btn" title="Move down" disabled={idx === list.length - 1} onClick={() => move(idx, idx + 1)}>▼</button>
              <button
                type="button"
                className="uad-icon-btn danger"
                title="Remove"
                onClick={() => {
                  if (window.confirm(`Remove "${itemLabel(item, idx)}"?`)) onChange(list.filter((_, i) => i !== idx));
                }}
              >✕</button>
            </div>
          </div>
          <div className="uad-grid">
            {renderItem(item, (key, value) => onChange(list.map((it, i) => (i === idx ? { ...it, [key]: value } : it))), idx)}
          </div>
        </div>
      ))}
      <button type="button" className="uad-add-btn" onClick={() => onChange([...list, newItem(list)])}>+ {addLabel}</button>
    </div>
  );
};

/** Editable list of plain strings shown as chips. */
const StringListEditor = ({ label, items, onChange, placeholder }) => {
  const [draft, setDraft] = useState('');
  const list = items || [];
  const add = () => {
    const v = draft.trim();
    if (!v || list.includes(v)) return;
    onChange([...list, v]);
    setDraft('');
  };
  return (
    <div className="uad-full">
      <label className="uad-label">{label}</label>
      {list.length > 0 && (
        <div className="uad-chips">
          {list.map((v, i) => (
            <span key={`${v}-${i}`} className="uad-chip">
              {v}
              <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(list.filter((_, j) => j !== i))}>×</button>
            </span>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="uad-input"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="uad-btn-secondary" onClick={add}>Add</button>
      </div>
    </div>
  );
};

// ── Page ───────────────────────────────────────────────────────

export const UpdateAboutPage = () => {
  const [domainName, setDomainName] = useState(() =>
    window.location.origin.endsWith('/') ? window.location.origin : `${window.location.origin}/`
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [toasts, setToasts] = useState([]);
  const [details, setDetails] = useState(() => normalizeDetails(defaultRestaurant));
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(normalizeDetails(defaultRestaurant)));

  const aboutDirty = useMemo(() => JSON.stringify(details) !== savedSnapshot, [details, savedSnapshot]);

  // GST & service types live in public.tenant_settings (admin's own tenant), saved by the same button.
  const [settings, setSettings] = useState(DEFAULT_TENANT_SETTINGS);
  const [settingsSnapshot, setSettingsSnapshot] = useState(settingsKey(DEFAULT_TENANT_SETTINGS));
  const [settingsStatus, setSettingsStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const settingsDirty = settingsStatus === 'ready' && settingsKey(settings) !== settingsSnapshot;

  // Razorpay keys (public.tenant_payment_gateways). Secrets are write-only: the server never sends them back.
  const [gateway, setGateway] = useState(EMPTY_GATEWAY);
  const [gatewayDraft, setGatewayDraft] = useState(gatewayDraftFrom(EMPTY_GATEWAY));
  const [gatewayStatus, setGatewayStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const gatewayDirty =
    gatewayStatus === 'ready' &&
    (gatewayDraft.enabled !== gateway.enabled ||
      gatewayDraft.keyId.trim() !== gateway.keyId ||
      !!gatewayDraft.keySecret.trim() ||
      !!gatewayDraft.webhookSecret.trim() ||
      gatewayDraft.clearWebhookSecret);
  const setDraft = (patch) => setGatewayDraft((g) => ({ ...g, ...patch }));

  const isDirty = aboutDirty || settingsDirty || gatewayDirty;

  const showToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type, duration: 3500 }]);
  };
  const dismissToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!isDirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  useEffect(() => {
    fetchTenantDetails();
    fetchSettings();
    fetchGateway();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSettings = async () => {
    setSettingsStatus('loading');
    try {
      const s = await tenantSettingsApi.get();
      setSettings(s);
      setSettingsSnapshot(settingsKey(s));
      setSettingsStatus('ready');
    } catch (err) {
      console.error('Error fetching tenant settings:', err);
      // Editing stays locked so defaults can never overwrite real saved values.
      setSettingsStatus('error');
    }
  };

  const fetchGateway = async () => {
    setGatewayStatus('loading');
    try {
      const g = { ...EMPTY_GATEWAY, ...(await paymentsApi.getGateway()) };
      setGateway(g);
      setGatewayDraft(gatewayDraftFrom(g));
      setGatewayStatus('ready');
    } catch (err) {
      console.error('Error fetching payment gateway:', err);
      setGatewayStatus('error');
    }
  };

  const fetchTenantDetails = async () => {
    if (aboutDirty && !window.confirm('Discard unsaved changes and reload from the server?')) return;
    try {
      setLoading(true);
      const res = await tenantApi.getTenantDetails(domainName);
      const parsed = parseDetails(res?.details);
      const next = normalizeDetails(parsed || defaultRestaurant);
      setDetails(next);
      setSavedSnapshot(JSON.stringify(next));
      showToast(parsed ? 'Details loaded' : 'No saved details for this domain — showing default template', parsed ? 'success' : 'info');
    } catch (err) {
      console.error('Error fetching tenant details:', err);
      showToast('Could not fetch details for this domain, showing default template', 'error');
    } finally {
      setLoading(false);
    }
  };

  const set = (path, value) => setDetails((d) => setIn(d, path, value));

  const handleSave = async () => {
    const problem = aboutDirty ? validate(details) : null;
    if (problem) {
      setActiveTab(problem.tab);
      showToast(problem.message, 'error');
      return;
    }
    const settingsProblem = settingsDirty ? validateSettings(settings) : null;
    if (settingsProblem) {
      setActiveTab(settingsProblem.includes('payment') ? 'payments' : 'gst');
      showToast(settingsProblem, 'error');
      return;
    }
    const gatewayProblem = gatewayDirty ? validateGateway(gatewayDraft, gateway) : null;
    if (gatewayProblem) {
      setActiveTab('payments');
      showToast(gatewayProblem, 'error');
      return;
    }
    setSaving(true);
    if (aboutDirty) {
      try {
        const final = finalize(details);
        await tenantApi.updateTenantDetails(final, domainName);
        setDetails(final);
        setSavedSnapshot(JSON.stringify(final));
        showToast('About page details saved', 'success');
      } catch (err) {
        console.error('Failed to update tenant details:', err);
        showToast(`About page save failed: ${err.message || 'unknown error'}`, 'error');
      }
    }
    // Keys first, so "online" is ready by the time the payment options are saved.
    if (gatewayDirty) {
      try {
        const g = { ...EMPTY_GATEWAY, ...(await paymentsApi.saveGateway(gatewayDraft)) };
        setGateway(g);
        setGatewayDraft(gatewayDraftFrom(g));
        setSettings((s) => ({ ...s, onlinePaymentReady: g.enabled && g.hasSecret }));
        showToast('Razorpay settings saved', 'success');
      } catch (err) {
        console.error('Failed to save Razorpay settings:', err);
        setActiveTab('payments');
        showToast(`Razorpay save failed: ${err.message || 'unknown error'}`, 'error');
      }
    }
    if (settingsDirty) {
      try {
        const saved = await tenantSettingsApi.update(settings);
        setSettings(saved);
        setSettingsSnapshot(settingsKey(saved));
        showToast('GST & service settings saved', 'success');
      } catch (err) {
        console.error('Failed to update tenant settings:', err);
        setActiveTab('gst');
        showToast(`GST settings save failed: ${err.message || 'unknown error'}`, 'error');
      }
    }
    setSaving(false);
  };

  const d = details;

  return (
    <div className="uad-page">
      <style>{STYLE}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <p style={{ fontSize: '.65rem', fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: '#C97B2B', marginBottom: 4 }}>
            System Settings & Branding
          </p>
          <h1 className="uad-title" style={{ fontSize: '2rem', fontWeight: 700, color: '#1C1A17', margin: 0 }}>
            Update About Page
          </h1>
          <p style={{ color: '#6B6459', fontSize: '.85rem', marginTop: 4 }}>
            Everything shown on the public About page for this domain.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {isDirty && <span className="uad-dirty">Unsaved changes</span>}
          <button className="uad-btn-primary" onClick={handleSave} disabled={saving || loading || !isDirty}>
            {saving ? '⏳ Saving…' : '💾 Save All Changes'}
          </button>
        </div>
      </div>

      {/* Domain selector */}
      <div className="uad-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <label className="uad-label">Target Domain Name</label>
          <input type="text" className="uad-input" disabled value={domainName} onChange={(e) => setDomainName(e.target.value)} placeholder="https://your-site.vercel.app/" />
        </div>
        <button type="button" className="uad-btn-secondary" onClick={fetchTenantDetails} disabled={loading}>
          {loading ? 'Fetching…' : '🔄 Load Details'}
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {TABS.map((tab) => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`uad-tab-btn ${activeTab === tab.key ? 'active' : 'inactive'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'general' && (
        <Card title="Restaurant Identity" sub="Name, slogan and the basics shown in the hero and footer.">
          <div className="uad-grid">
            <Field label="Restaurant Name *" value={d.name} onChange={(v) => set(['name'], v)} />
            <Field label="Founded Year" type="number" min={1800} max={2100} value={d.foundedYear} onChange={(v) => set(['foundedYear'], v)} />
            <Field label="City" value={d.city} onChange={(v) => set(['city'], v)} />
            <Field label="Main Slogan" full value={d.slogan} onChange={(v) => set(['slogan'], v)} />
            <Field label="Tagline" full value={d.tagline} onChange={(v) => set(['tagline'], v)} />
          </div>
        </Card>
      )}

      {activeTab === 'story' && (
        <>
          <Card title="Story, Mission & Vision">
            <div className="uad-grid">
              <Field label="Our Story" full rows={5} value={d.about.story} onChange={(v) => set(['about', 'story'], v)} />
              <Field label="Mission Statement" full rows={3} value={d.about.mission} onChange={(v) => set(['about', 'mission'], v)} />
              <Field label="Vision Statement" full rows={3} value={d.about.vision} onChange={(v) => set(['about', 'vision'], v)} />
            </div>
          </Card>

          <Card title="Why Choose Us" sub="Feature cards with an icon, title and short description.">
            <ListEditor
              items={d.about.whyChooseUs}
              onChange={(v) => set(['about', 'whyChooseUs'], v)}
              itemLabel={(it, i) => it.text || `Highlight ${i + 1}`}
              addLabel="Add highlight"
              newItem={(list) => ({ text: '', desc: '', icon: ABOUT_ICON_NAMES[list.length % 6] })}
              renderItem={(it, update) => (
                <>
                  <Field label="Title" value={it.text} onChange={(v) => update('text', v)} />
                  <div>
                    <label className="uad-label">Icon</label>
                    <select className="uad-select" value={it.icon} onChange={(e) => update('icon', e.target.value)}>
                      {ABOUT_ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                  <Field label="Description" full value={it.desc} onChange={(v) => update('desc', v)} />
                </>
              )}
            />
          </Card>

          <Card title="Timeline / Milestones">
            <ListEditor
              items={d.about.timeline}
              onChange={(v) => set(['about', 'timeline'], v)}
              itemLabel={(it, i) => [it.year, it.title].filter(Boolean).join(' — ') || `Milestone ${i + 1}`}
              addLabel="Add milestone"
              newItem={() => ({ year: '', title: '', description: '' })}
              renderItem={(it, update) => (
                <>
                  <Field label="Date / Year" placeholder="Jun 2018" value={it.year} onChange={(v) => update('year', v)} />
                  <Field label="Title" value={it.title} onChange={(v) => update('title', v)} />
                  <Field label="Description" full rows={2} value={it.description} onChange={(v) => update('description', v)} />
                </>
              )}
            />
          </Card>
        </>
      )}

      {activeTab === 'testimonials' && (
        <Card title="Testimonials" sub="Rotating customer quotes.">
          <ListEditor
            items={d.about.testimonials}
            onChange={(v) => set(['about', 'testimonials'], v)}
            itemLabel={(it, i) => it.name || `Testimonial ${i + 1}`}
            addLabel="Add testimonial"
            newItem={(list) => ({ id: Math.max(0, ...list.map((t) => Number(t.id) || 0)) + 1, name: '', role: '', rating: 5, comment: '' })}
            renderItem={(it, update) => (
              <>
                <Field label="Name" value={it.name} onChange={(v) => update('name', v)} />
                <Field label="Role" placeholder="Regular Diner" value={it.role} onChange={(v) => update('role', v)} />
                <div>
                  <label className="uad-label">Rating</label>
                  <select className="uad-select" value={it.rating ?? 5} onChange={(e) => update('rating', Number(e.target.value))}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
                  </select>
                </div>
                <Field label="Comment" full rows={3} value={it.comment} onChange={(v) => update('comment', v)} />
              </>
            )}
          />
        </Card>
      )}

      {activeTab === 'stats' && (
        <Card title="Key Metrics" sub="Numbers shown in the hero stats strip.">
          <div className="uad-grid">
            <Field label="Customer Rating (0–5)" type="number" step="0.1" min={0} max={5} value={d.statistics.customerRating} onChange={(v) => set(['statistics', 'customerRating'], v)} />
            <Field label="Review Count" type="number" min={0} value={d.statistics.reviewCount} onChange={(v) => set(['statistics', 'reviewCount'], v)} />
            <Field label="Years of Experience" type="number" min={0} value={d.statistics.yearsOfExperience} onChange={(v) => set(['statistics', 'yearsOfExperience'], v)} />
            <Field label="Menu Items" type="number" min={0} value={d.statistics.menuItems} onChange={(v) => set(['statistics', 'menuItems'], v)} />
            <Field label="Avg Prep Time (mins)" type="number" min={0} value={d.statistics.averagePreparationTime} onChange={(v) => set(['statistics', 'averagePreparationTime'], v)} />
            <Field label="Avg Delivery Time (mins)" type="number" min={0} value={d.statistics.averageDeliveryTime} onChange={(v) => set(['statistics', 'averageDeliveryTime'], v)} />
            <Field label="Repeat Customers (%)" type="number" min={0} max={100} value={d.statistics.repeatCustomers} onChange={(v) => set(['statistics', 'repeatCustomers'], v)} />
            <Field label="Branches / Outlets" type="number" min={0} value={d.statistics.branches} onChange={(v) => set(['statistics', 'branches'], v)} />
          </div>
        </Card>
      )}

      {activeTab === 'awards' && (
        <>
          <Card title="Awards">
            <ListEditor
              items={d.awards}
              onChange={(v) => set(['awards'], v)}
              itemLabel={(it, i) => it.title || `Award ${i + 1}`}
              addLabel="Add award"
              newItem={() => ({ title: '', description: '', date: '' })}
              renderItem={(it, update) => (
                <>
                  <Field label="Title" value={it.title} onChange={(v) => update('title', v)} />
                  <Field label="Date" type="date" value={it.date} onChange={(v) => update('date', v)} />
                  <Field label="Description" full rows={2} value={it.description} onChange={(v) => update('description', v)} />
                </>
              )}
            />
          </Card>

          <Card title="Events">
            <ListEditor
              items={d.events}
              onChange={(v) => set(['events'], v)}
              itemLabel={(it, i) => it.title || `Event ${i + 1}`}
              addLabel="Add event"
              newItem={() => ({ title: '', price: 0, description: '', startDate: '', endDate: '', time: '' })}
              renderItem={(it, update) => (
                <>
                  <Field label="Title" value={it.title} onChange={(v) => update('title', v)} />
                  <Field label="Price (₹)" type="number" min={0} value={it.price} onChange={(v) => update('price', v)} />
                  <Field label="Start Date" type="date" value={it.startDate} onChange={(v) => update('startDate', v)} />
                  <Field label="End Date" type="date" value={it.endDate} onChange={(v) => update('endDate', v)} />
                  <Field label="Time" placeholder="7:30 PM Onwards" value={it.time} onChange={(v) => update('time', v)} />
                  <Field label="Description" full rows={2} value={it.description} onChange={(v) => update('description', v)} />
                </>
              )}
            />
          </Card>
        </>
      )}

      {activeTab === 'offers' && (
        <>
          <Card title="Special Offers" sub="Coupon cards customers can copy.">
            <ListEditor
              items={d.specialOffers}
              onChange={(v) => set(['specialOffers'], v)}
              itemLabel={(it, i) => it.title || `Offer ${i + 1}`}
              addLabel="Add offer"
              newItem={() => ({ id: `OFF${Date.now().toString().slice(-5)}`, title: '', description: '', discount: '', validTill: '', code: '' })}
              renderItem={(it, update) => (
                <>
                  <Field label="Title" value={it.title} onChange={(v) => update('title', v)} />
                  <Field label="Coupon Code" value={it.code} onChange={(v) => update('code', v.toUpperCase().replace(/\s/g, ''))} />
                  <Field label="Discount Badge" placeholder="20% OFF" value={it.discount} onChange={(v) => update('discount', v)} />
                  <Field label="Valid Till" type="date" value={it.validTill} onChange={(v) => update('validTill', v)} />
                  <Field label="Description" full rows={2} value={it.description} onChange={(v) => update('description', v)} />
                </>
              )}
            />
          </Card>

          <Card title="Loyalty Tiers" sub="Membership cards in the loyalty slider.">
            <ListEditor
              items={d.loyaltyProgram}
              onChange={(v) => set(['loyaltyProgram'], v)}
              itemLabel={(it, i) => it.programName || `Tier ${i + 1}`}
              addLabel="Add loyalty tier"
              newItem={() => ({ programName: '', description: '', benefits: [], colorCode: '#0F2922', price: 'free' })}
              renderItem={(it, update) => (
                <>
                  <Field label="Program Name" value={it.programName} onChange={(v) => update('programName', v)} />
                  <Field label="Price" placeholder="free or ₹499/year" value={it.price} onChange={(v) => update('price', v)} />
                  <div>
                    <label className="uad-label">Card Colour</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="color"
                        aria-label="Pick colour"
                        value={HEX_RE.test(it.colorCode || '') && it.colorCode.length === 7 ? it.colorCode : '#0F2922'}
                        onChange={(e) => update('colorCode', e.target.value)}
                        style={{ width: 44, height: 40, border: '1.5px solid #E4DDD2', borderRadius: 10, padding: 2, background: '#fff', cursor: 'pointer' }}
                      />
                      <input className="uad-input" value={it.colorCode ?? ''} onChange={(e) => update('colorCode', e.target.value)} />
                    </div>
                  </div>
                  <Field label="Description" full rows={2} value={it.description} onChange={(v) => update('description', v)} />
                  <StringListEditor label="Benefits" items={it.benefits} onChange={(v) => update('benefits', v)} placeholder="Type a benefit and press Enter" />
                </>
              )}
            />
          </Card>

          <Card title="Delivery Partners">
            <div className="uad-grid">
              <StringListEditor label="Partners" items={d.deliveryPartners} onChange={(v) => set(['deliveryPartners'], v)} placeholder="e.g. Swiggy" />
            </div>
          </Card>
        </>
      )}

      {activeTab === 'contact' && (
        <>
          <Card title="Contact">
            <div className="uad-grid">
              <Field label="Phone Number" type="tel" value={d.contact.phone} onChange={(v) => set(['contact', 'phone'], v)} />
              <Field label="Email Address" type="email" value={d.contact.email} onChange={(v) => set(['contact', 'email'], v)} />
            </div>
          </Card>

          <Card title="Address & Map Location" sub="Latitude/longitude power the “Get directions” link.">
            <div className="uad-grid">
              <Field label="Street" full value={d.contact.address.street} onChange={(v) => set(['contact', 'address', 'street'], v)} />
              <Field label="City" value={d.contact.address.city} onChange={(v) => set(['contact', 'address', 'city'], v)} />
              <Field label="State" value={d.contact.address.state} onChange={(v) => set(['contact', 'address', 'state'], v)} />
              <Field label="Postal Code" value={d.contact.address.postalCode} onChange={(v) => set(['contact', 'address', 'postalCode'], v)} />
              <Field label="Country" value={d.contact.address.country} onChange={(v) => set(['contact', 'address', 'country'], v)} />
              <Field label="Latitude" type="number" step="any" value={d.contact.location.latitude} onChange={(v) => set(['contact', 'location', 'latitude'], v)} />
              <Field label="Longitude" type="number" step="any" value={d.contact.location.longitude} onChange={(v) => set(['contact', 'location', 'longitude'], v)} />
            </div>
          </Card>

          <Card title="Working Hours" sub="Write “Closed” for days you are shut.">
            <div className="uad-grid">
              {DAYS.map((day) => (
                <Field
                  key={day}
                  label={day.charAt(0).toUpperCase() + day.slice(1)}
                  placeholder="10:00 AM - 10:00 PM"
                  value={d.contact.workingHours[day]}
                  onChange={(v) => set(['contact', 'workingHours', day], v)}
                />
              ))}
            </div>
          </Card>

          <Card title="Social Media" sub="Leave a link empty to hide that icon.">
            <div className="uad-grid">
              {SOCIAL_KEYS.map((key) => (
                <Field
                  key={key}
                  label={key.charAt(0).toUpperCase() + key.slice(1)}
                  type="url"
                  placeholder={`https://${key}.com/yourpage`}
                  value={d.contact.socialMedia[key]}
                  onChange={(v) => set(['contact', 'socialMedia', key], v)}
                />
              ))}
            </div>
          </Card>
        </>
      )}

      {activeTab === 'gst' && (
        <Card
          title="GST & Service Types"
          sub="Applies to your restaurant account (the tenant you are logged in to), not the domain above. GST is added on top of menu prices and shown as CGST + SGST."
        >
          {settingsStatus === 'loading' && <p className="uad-hint">Loading settings…</p>}
          {settingsStatus === 'error' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <p style={{ color: '#A63A2C', fontSize: '.85rem', margin: 0 }}>Could not load the current settings, so editing is locked.</p>
              <button type="button" className="uad-btn-secondary" onClick={fetchSettings}>Retry</button>
            </div>
          )}
          {settingsStatus === 'ready' && (
            <div className="uad-grid">
              <Field
                label="GST %"
                type="number"
                step="0.01"
                min={0}
                max={28}
                value={settings.gstPercent}
                onChange={(v) => setSettings((s) => ({ ...s, gstPercent: v }))}
                hint={
                  Number(settings.gstPercent) > 0
                    ? `Bill shows CGST ${Number(settings.gstPercent) / 2}% + SGST ${Number(settings.gstPercent) / 2}%. Use 0 for no GST.`
                    : 'No GST will be charged.'
                }
              />
              <Field
                label="GSTIN"
                placeholder="33ABCDE1234F1Z5"
                maxLength={15}
                value={settings.gstin}
                onChange={(v) => setSettings((s) => ({ ...s, gstin: v.toUpperCase().replace(/\s/g, '') }))}
                hint="Printed on the bill. Leave empty if not registered."
              />
              <div className="uad-full">
                <label className="uad-label">Allowed Service Types</label>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {SERVICE_TYPE_OPTIONS.map(({ value, label }) => {
                    const on = settings.serviceTypes.includes(value);
                    return (
                      <label
                        key={value}
                        className={`uad-tab-btn ${on ? 'active' : 'inactive'}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setSettings((s) => ({
                              ...s,
                              // keep the canonical order dinein, takeaway, delivery
                              serviceTypes: SERVICE_TYPE_OPTIONS.map((o) => o.value).filter((t) =>
                                t === value ? !on : s.serviceTypes.includes(t)
                              ),
                            }))
                          }
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
                <p className="uad-hint">Customers can only pick these at checkout. At least one is required.</p>
              </div>

              {settings.serviceTypes.includes('delivery') && (
                <div className="uad-full" style={{ borderTop: '1px solid #E4DDD2', paddingTop: 18 }}>
                  <h4 className="uad-card-title" style={{ fontSize: '1rem' }}>🛵 Delivery range</h4>
                  <p className="uad-card-sub">
                    Tap the map to set your restaurant. The red circle is the area you deliver to (straight-line distance).
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    {Number.isFinite(Number(details.contact?.location?.latitude)) && (
                      <button
                        type="button"
                        className="uad-btn-secondary"
                        onClick={() =>
                          setSettings((s) => ({
                            ...s,
                            storeLatitude: Number(details.contact.location.latitude),
                            storeLongitude: Number(details.contact.location.longitude),
                          }))
                        }
                      >
                        Use About page location
                      </button>
                    )}
                  </div>
                  <MapPicker
                    value={settings.storeLatitude != null ? { lat: settings.storeLatitude, lng: settings.storeLongitude } : null}
                    onChange={(p) => setSettings((s) => ({ ...s, storeLatitude: p.lat, storeLongitude: p.lng }))}
                    circle={
                      settings.storeLatitude != null
                        ? { lat: settings.storeLatitude, lng: settings.storeLongitude, radiusKm: Number(settings.deliveryRadiusKm) || 0 }
                        : null
                    }
                    showStore={false}
                    fitCircle
                    height={340}
                  />
                  <div className="uad-grid" style={{ marginTop: 14 }}>
                    <Field
                      label="Delivery radius (km)"
                      type="number"
                      step="0.5"
                      min={0.5}
                      max={50}
                      value={settings.deliveryRadiusKm || ''}
                      onChange={(v) => setSettings((s) => ({ ...s, deliveryRadiusKm: v }))}
                      hint="Orders outside this distance are refused."
                    />
                    <Field
                      label="Delivery fee (₹)"
                      type="number"
                      step="1"
                      min={0}
                      value={settings.deliveryFee}
                      onChange={(v) => setSettings((s) => ({ ...s, deliveryFee: v }))}
                      hint="Flat fee per delivery order. No GST is added on it."
                    />
                    <Field
                      label="Free delivery above (₹)"
                      type="number"
                      step="1"
                      min={0}
                      value={settings.freeDeliveryAbove ?? ''}
                      onChange={(v) => setSettings((s) => ({ ...s, freeDeliveryAbove: v === '' ? null : v }))}
                      hint="Item total (before GST). Leave empty to always charge the fee."
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'payments' && (
        <>
          <Card
            title="Payment options"
            sub="What customers can choose at checkout. Applies to your restaurant account (the tenant you are logged in to)."
          >
            {settingsStatus === 'loading' && <p className="uad-hint">Loading settings…</p>}
            {settingsStatus === 'error' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <p style={{ color: '#A63A2C', fontSize: '.85rem', margin: 0 }}>Could not load the current settings, so editing is locked.</p>
                <button type="button" className="uad-btn-secondary" onClick={fetchSettings}>Retry</button>
              </div>
            )}
            {settingsStatus === 'ready' && (
              <>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {PAYMENT_MODE_OPTIONS.map(({ value, label }) => {
                    const on = settings.paymentModes.includes(value);
                    return (
                      <label
                        key={value}
                        className={`uad-tab-btn ${on ? 'active' : 'inactive'}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setSettings((s) => ({
                              ...s,
                              paymentModes: PAYMENT_MODE_OPTIONS.map((o) => o.value).filter((m) =>
                                m === value ? !on : s.paymentModes.includes(m)
                              ),
                            }))
                          }
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
                <p className="uad-hint">
                  Online orders reach the kitchen only after the payment succeeds. At least one option is required.
                </p>
                {settings.paymentModes.includes('online') && !(gatewayDraft.enabled && (gateway.hasSecret || gatewayDraft.keySecret.trim())) && (
                  <p style={{ color: '#A63A2C', fontSize: '.8rem', margin: '8px 0 0' }}>
                    ⚠️ Pay online won&apos;t show at checkout until Razorpay below is enabled with valid keys
                    {settings.paymentModes.length === 1 ? ' (customers get pay at counter meanwhile)' : ''}.
                  </p>
                )}
              </>
            )}
          </Card>

          <Card
            title="Razorpay account"
            sub="Payments go straight to your own Razorpay account. Get the keys from Razorpay Dashboard → Account & Settings → API Keys."
          >
            {gatewayStatus === 'loading' && <p className="uad-hint">Loading Razorpay settings…</p>}
            {gatewayStatus === 'error' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <p style={{ color: '#A63A2C', fontSize: '.85rem', margin: 0 }}>Could not load Razorpay settings.</p>
                <button type="button" className="uad-btn-secondary" onClick={fetchGateway}>Retry</button>
              </div>
            )}
            {gatewayStatus === 'ready' && (
              <div className="uad-grid">
                <div className="uad-full" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <label
                    className={`uad-tab-btn ${gatewayDraft.enabled ? 'active' : 'inactive'}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                  >
                    <input
                      type="checkbox"
                      checked={gatewayDraft.enabled}
                      onChange={(e) => setDraft({ enabled: e.target.checked })}
                    />
                    Enable Razorpay
                  </label>
                  {(() => {
                    const k = gatewayDraft.keyId.trim();
                    const mode = k.startsWith('rzp_live_') ? 'live' : k.startsWith('rzp_test_') ? 'test' : '';
                    if (!mode) return null;
                    return (
                      <span style={{
                        fontSize: '.7rem', fontWeight: 700, letterSpacing: '.08em', padding: '4px 10px', borderRadius: 99,
                        background: mode === 'live' ? '#E7F6EC' : '#FFF4E0', color: mode === 'live' ? '#1E7B3C' : '#9A5B00',
                      }}>
                        {mode === 'live' ? 'LIVE – real money' : 'TEST MODE – no real money'}
                      </span>
                    );
                  })()}
                </div>
                <Field
                  label="Key ID"
                  placeholder="rzp_live_XXXXXXXXXXXXXX"
                  value={gatewayDraft.keyId}
                  onChange={(v) => setDraft({ keyId: v.trim() })}
                  autoComplete="off"
                  spellCheck={false}
                />
                <Field
                  label="Key Secret"
                  type="password"
                  placeholder={gateway.hasSecret ? '•••••••• saved (leave empty to keep)' : 'Paste the Key Secret'}
                  value={gatewayDraft.keySecret}
                  onChange={(v) => setDraft({ keySecret: v })}
                  autoComplete="new-password"
                  hint="Stored encrypted. It is never shown again; paste a new one to replace it."
                />
                <div className="uad-full" style={{ borderTop: '1px solid #E4DDD2', paddingTop: 18 }}>
                  <h4 className="uad-card-title" style={{ fontSize: '1rem' }}>🔔 Webhook (recommended)</h4>
                  <p className="uad-card-sub">
                    Confirms payments even if the customer closes the page right after paying. In Razorpay Dashboard → Webhooks → Add,
                    paste this URL, pick the events <strong>payment.captured</strong> and <strong>order.paid</strong>, set a secret and enter the same secret here.
                  </p>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 14 }}>
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <label className="uad-label">Webhook URL</label>
                      <input className="uad-input" readOnly value={gateway.webhookUrl} onFocus={(e) => e.target.select()} />
                    </div>
                    <button
                      type="button"
                      className="uad-btn-secondary"
                      onClick={() =>
                        navigator.clipboard?.writeText(gateway.webhookUrl)
                          .then(() => showToast('Webhook URL copied', 'success'))
                          .catch(() => showToast('Copy failed, select the URL and copy it', 'error'))
                      }
                    >
                      📋 Copy
                    </button>
                  </div>
                  <div className="uad-grid">
                    <Field
                      label="Webhook secret"
                      type="password"
                      placeholder={gateway.hasWebhookSecret && !gatewayDraft.clearWebhookSecret ? '•••••••• saved (leave empty to keep)' : 'Same secret as in Razorpay'}
                      value={gatewayDraft.webhookSecret}
                      onChange={(v) => setDraft({ webhookSecret: v, clearWebhookSecret: false })}
                      autoComplete="new-password"
                    />
                    {gateway.hasWebhookSecret && (
                      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                        <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: '.85rem', color: '#5B5A4E' }}>
                          <input
                            type="checkbox"
                            checked={gatewayDraft.clearWebhookSecret}
                            onChange={(e) => setDraft({ clearWebhookSecret: e.target.checked, webhookSecret: '' })}
                          />
                          Remove saved webhook secret
                        </label>
                      </div>
                    )}
                  </div>
                </div>
                <p className="uad-hint uad-full">
                  Keys are checked with Razorpay when you save. Use test keys first, place a test order, then switch to live keys.
                </p>
              </div>
            )}
          </Card>
        </>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default UpdateAboutPage;
