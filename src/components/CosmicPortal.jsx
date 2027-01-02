import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { drawTunnel, lensMap } from './portalEffects';
import './CosmicPortal.css';

export function CosmicPortal({ task }) {
  const setFlight = useOutletContext();
  const entering = useRef(false);
  const target = '/entry/' + task.id;
  const label = 'Add ' + task.title + ' affirmation';
  function activate(event) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (entering.current) return event.preventDefault();
    entering.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();

    setFlight(current => current ?? { source: '/', target });
  }
  return (
    <Link className="steps-affirmation-add" to={target} onClick={activate} aria-label={label} title={label}>
      <span className="cosmic-portal" aria-hidden="true"><i /></span>
    </Link>
  );
}

export function PortalFlight({ flight, setFlight }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const canvas = useRef(null);
  const lens = useRef(null);
  const map = useRef(null);
  const departed = useRef(false);
  const reverse = flight.target === '/';
  const changeRoute = useEffectEvent(() => navigate(flight.target));

  useLayoutEffect(() => {
    // Cancel if another navigation (including daily completion) wins the race.
    if (pathname !== (departed.current ? flight.target : flight.source)) setFlight(null);
  }, [pathname, flight, setFlight]);

  useLayoutEffect(() => {
    const surface = canvas.current;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(devicePixelRatio, 1.5);
    surface.width = width * ratio;
    surface.height = height * ratio;
    const ctx = surface.getContext('2d');
    ctx.scale(ratio, ratio);
    const span = Math.hypot(width, height);
    let x = width / 2;
    let y = height / 2;
    let scene;

    // Home mounts midway through the return. Measure before applying any warp.
    function prepareHome() {
      const button = document.querySelector('.steps-affirmation-add');
      if (!button) return;
      scene = button.closest('.steps-dashboard');
      const rect = button.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
      map.current.setAttribute('href', lensMap(width, height, x, y));
      scene.style.transformOrigin = x + 'px ' + y + 'px';
    }

    if (!reverse) prepareHome();
    const start = performance.now();
    let frame;
    function animate(now) {
      const elapsed = Math.max(0, now - start);
      // Replay the same 1800ms timeline backwards at double speed.
      const ms = reverse ? Math.max(0, 1800 - 2 * elapsed) : elapsed;
      if (reverse && !scene && departed.current) prepareHome();
      const pull = Math.min(1, Math.max(0, (ms - 200) / 500));
      const ease = pull * pull * (3 - 2 * pull);
      const dx = (width / 2 - x) * ease;
      const dy = (height / 2 - y) * ease;
      if (scene?.isConnected && pull > 0) {
        scene.style.filter = 'url(#portal-lens)';
        lens.current.setAttribute('scale', span * ease * 1.65);
        scene.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (ease * ease * 90) +
          'deg) scale(' + (1 - ease * .99) + ')';
      } else if (scene?.isConnected && reverse) {
        scene.style.removeProperty('filter');
        scene.style.removeProperty('transform');
      }
      drawTunnel(ctx, width, height, x + dx, y + dy, ms, ease);
      if (!departed.current && (reverse ? ms <= 1300 : ms >= 700)) {
        departed.current = true;
        changeRoute();
      }
      if (elapsed < (reverse ? 900 : 1800)) frame = requestAnimationFrame(animate);
      else setFlight(null);
    }
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      scene?.style.removeProperty('transform-origin');
      scene?.style.removeProperty('transform');
      scene?.style.removeProperty('filter');
    };
  }, [reverse, setFlight]);

  return (
    <div className="portal-flight" data-reverse={reverse} aria-hidden="true">
      <svg width="0" height="0">
        <filter id="portal-lens" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage ref={map} preserveAspectRatio="none" result="warp" />
          <feDisplacementMap ref={lens} in="SourceGraphic" in2="warp" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <canvas ref={canvas} />
    </div>
  );
}
