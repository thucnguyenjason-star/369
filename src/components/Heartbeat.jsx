import { Activity, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { setLandscapeTint } from '../lib/browserEdges';
import './Heartbeat.css';

export default function Heartbeat({ children, gratitude }) {
  const { pathname } = useLocation();
  const [route, setRoute] = useState({ path: pathname, direction: null });
  const layer = useRef(null);
  const inGallery = pathname === '/grateful';

  // Keep the outgoing scene in the same DOM position across history changes.
  // Initial loads and unrelated routes never play a heartbeat.
  if (route.path !== pathname) {
    const entering = route.path === '/' && inGallery;
    const exiting = route.path === '/grateful' && pathname === '/';
    const animate = gratitude && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setRoute({ path: pathname, direction: animate && entering ? 'enter' : animate && exiting ? 'exit' : null });
  }
  const direction = gratitude && route.direction;

  useLayoutEffect(() => {
    if (!direction) {
      if (inGallery) setLandscapeTint('#e9e6da');
      return;
    }
    const page = layer.current;
    const heart = page.parentElement.querySelector('.glyph-gratitude');
    function finish() {
      setRoute({ path: pathname, direction: null });
    }
    if (!heart || !CSS.supports('clip-path', 'circle(1px)')) {
      finish();
      return;
    }

    const home = heart.closest('.steps-dashboard');
    home.inert = true;
    function measure() {
      const bounds = page.getBoundingClientRect();
      const icon = heart.getBoundingClientRect();
      const x = icon.left + icon.width / 2 - bounds.left;
      const y = icon.top + icon.height / 2 - bounds.top;
      const radius = Math.hypot(Math.max(x, bounds.width - x), Math.max(y, bounds.height - y));
      page.style.setProperty('--heart-x', x + 'px');
      page.style.setProperty('--heart-y', y + 'px');
      page.style.setProperty('--heart-radius', Math.ceil(radius) + 2 + 'px');
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    observer.observe(home);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', finish);
    // Release interaction even if the browser drops animationend on suspension.
    const fallback = setTimeout(finish, 2000);
    return () => {
      home.inert = false;
      observer.disconnect();
      motion.removeEventListener('change', finish);
      clearTimeout(fallback);
    };
  }, [direction, inGallery, pathname]);

  return (
    <>
      <Activity mode={inGallery && !direction ? 'hidden' : 'visible'}>
        {children}
      </Activity>
      {gratitude && (inGallery || direction) && (
        <div className="heartbeat-page" ref={layer} data-heartbeat={direction} inert={!!direction}
          onAnimationEnd={event => {
            if (event.target === event.currentTarget && event.animationName.startsWith('heartbeat-')) {
              setRoute({ path: pathname, direction: null });
            }
          }}>
          {gratitude}
        </div>
      )}
    </>
  );
}
