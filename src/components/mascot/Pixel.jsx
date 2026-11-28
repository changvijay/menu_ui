import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { startMascot } from './mascot';
import { sectionFromPath } from './mascotMood';
import './mascot.css';

// Pages Pixel suggests on every third click.
const PAGES = [
  { path: '/', label: 'Menu' },
  { path: '/about', label: 'About us page' },
  { path: '/orders', label: 'Orders page' },
  { path: '/contact', label: 'Contact page' },
];

/** Pixel, the site mascot. The markup lives here; ./mascot.ts brings it to life. */
export function Pixel() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const handle = useRef(null);
  const pathRef = useRef(pathname);
  const tipRef = useRef(0);
  const disabled = pathname.startsWith('/admin');

  useEffect(() => {
    const root = rootRef.current;
    if (!root || disabled) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cta = () => {
      const pages = PAGES.filter((p) => p.path !== pathRef.current);
      const p = pages[tipRef.current++ % pages.length];
      return p ? { href: p.path, label: `Try the ${p.label.toLowerCase()}` } : null;
    };
    handle.current = startMascot(root, { reduce, cta });
    handle.current?.setSection(sectionFromPath(pathRef.current));
    return () => {
      handle.current?.destroy();
      handle.current = null;
    };
  }, [disabled]);

  // New page: new lines and mood, and close any open bubble.
  useEffect(() => {
    pathRef.current = pathname;
    handle.current?.setSection(sectionFromPath(pathname));
    handle.current?.closeBubble();
  }, [pathname]);

  if (disabled) return null;

  return (
    <div ref={rootRef} className="mascot" data-mood="happy" hidden>
      <div className="mascot-fig">
        <div className="mascot-bubble" role="status" aria-live="polite">
          <p style={{ fontSize: 13.5, lineHeight: '24px', margin: 0 }} />
          {/* mascot.ts sets the real href; preventDefault keeps navigation inside the SPA. */}
          <Link
            className="mascot-cta"
            to="/"
            hidden
            onClick={(e) => {
              e.preventDefault();
              navigate(e.currentTarget.getAttribute('href') || '/');
            }}
          >
            <span>Try another page</span> <span aria-hidden="true">→</span>
          </Link>
        </div>
        <button className="mascot-btn" type="button" aria-label="Pixel, the site mascot. Press for a tip">
          <svg className="pixel" viewBox="0 0 120 100" aria-hidden="true" focusable="false">
            <g className="pixel-act">
              <g className="pixel-bob">
                <g className="pixel-ear pixel-ear-l"><path d="M32 34 C16 31 7 48 10 68 C12 80 23 81 27 70 C29 60 31 48 36 40 Z" /></g>
                <g className="pixel-ear pixel-ear-r"><path d="M88 34 C104 31 113 48 110 68 C108 80 97 81 93 70 C91 60 89 48 84 40 Z" /></g>
                <g className="pixel-head">
                  <line className="pixel-stalk" x1="60" y1="25" x2="60" y2="13" />
                  <circle className="pixel-bulb" cx="60" cy="9" r="5" />
                  <rect className="pixel-skull" x="20" y="24" width="80" height="72" rx="24" />
                  <rect className="pixel-screen" x="30" y="37" width="60" height="44" rx="14" />
                  <g className="pixel-eyes">
                    <g className="v e-open"><rect x="41" y="49" width="8" height="12" rx="4" /><rect x="71" y="49" width="8" height="12" rx="4" /></g>
                    <g className="v e-happy"><path d="M39 58 q6 -8 12 0" /><path d="M69 58 q6 -8 12 0" /></g>
                    <g className="v e-closed"><path d="M39 55 q6 5 12 0" /><path d="M69 55 q6 5 12 0" /></g>
                    <g className="v e-wow"><circle className="ring" cx="45" cy="55" r="6" /><circle className="ring" cx="75" cy="55" r="6" /><circle cx="45" cy="55" r="2.2" /><circle cx="75" cy="55" r="2.2" /></g>
                    <g className="v e-star">
                      <polygon points="45,49 46.5,52.9 50.7,53.2 47.5,55.8 48.5,59.9 45,57.6 41.5,59.9 42.5,55.8 39.3,53.2 43.5,52.9" />
                      <polygon points="75,49 76.5,52.9 80.7,53.2 77.5,55.8 78.5,59.9 75,57.6 71.5,59.9 72.5,55.8 69.3,53.2 73.5,52.9" />
                    </g>
                    <g className="v e-dizzy"><path d="M41 51 l8 8 M49 51 l-8 8" /><path d="M71 51 l8 8 M79 51 l-8 8" /></g>
                    <g className="v e-heart">
                      <path d="M45 60 C38 55 39 49 42.5 49.5 C44 49.7 45 51 45 52 C45 51 46 49.7 47.5 49.5 C51 49 52 55 45 60 Z" />
                      <path d="M75 60 C68 55 69 49 72.5 49.5 C74 49.7 75 51 75 52 C75 51 76 49.7 77.5 49.5 C81 49 82 55 75 60 Z" />
                    </g>
                  </g>
                  <path className="v m-smile" d="M54 70 q6 5 12 0" />
                  <path className="v m-open" d="M53 68 q7 10 14 0 Z" />
                  <circle className="v m-o" cx="60" cy="71" r="3.2" />
                  <path className="v m-flat" d="M55 71 h10" />
                  <path className="v m-wavy" d="M53 71 q3.5 -3 7 0 q3.5 3 7 0" />
                  <g className="v blush"><ellipse cx="37" cy="68" rx="4" ry="2.5" /><ellipse cx="83" cy="68" rx="4" ry="2.5" /></g>
                </g>
                <g className="v zzz"><text x="94" y="24">z</text><text x="103" y="13">z</text></g>
                <g className="v qmark"><text x="70" y="14">?</text></g>
              </g>
            </g>
          </svg>
        </button>
      </div>
    </div>
  );
}

export default Pixel;
