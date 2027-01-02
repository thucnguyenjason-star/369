import { useEffect, useLayoutEffect, useRef } from 'react';
import { mobileViewport, viewportSize } from '../lib/keyboardViewport';
import { coverBrowserEdges } from '../lib/browserEdges';
import './Universe.css';

const orbits = [
  { radius: 109, angle: 16, seconds: 20, size: 2.5, color: '#fff1ce' },
  { radius: 78.5, angle: 199.5, seconds: 14, size: 2.45, color: '#c7dff6', reverse: true },
  { radius: 47, angle: 71, seconds: 9, size: 1.65, color: '#ffe5ae' },
];

export default function Universe({ sequence, onExited }) {
  const layer = useRef(null);
  const launch = sequence === 'launch';
  const hold = launch ? 2300 : 4300;

  useLayoutEffect(() => coverBrowserEdges(layer.current), []);

  useLayoutEffect(() => {
    if (sequence !== 'daily' || !mobileViewport()) return;
    const element = layer.current;
    const view = window.visualViewport;
    function fit() {
      const { top, left, width, height } = viewportSize();
      Object.assign(element.style, {
        top: top + 'px', left: left + 'px', width: width + 'px', height: height + 'px',
      });
      element.style.setProperty('--universe-size', Math.min(width, height) + 'px');
    }
    document.documentElement.classList.add('universe-locked');
    fit();
    view?.addEventListener('resize', fit);
    view?.addEventListener('scroll', fit);
    window.addEventListener('resize', fit);
    return () => {
      view?.removeEventListener('resize', fit);
      view?.removeEventListener('scroll', fit);
      window.removeEventListener('resize', fit);
      document.documentElement.classList.remove('universe-locked');
    };
  }, [sequence]);

  useEffect(() => {
    function keydown(event) {
      if (['Escape', 'Enter', ' '].includes(event.key) && !event.repeat) {
        event.preventDefault();
        layer.current?.click();
      }
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);

  function skip() {
    if (launch) {
      onExited();
      return;
    }
    // Seek only the parent fade. The nested orbits keep their current phase.
    const exit = layer.current.getAnimations().find(a => a.animationName === 'universe-exit');
    if (exit && exit.currentTime < hold) exit.currentTime = hold;
  }

  return (
    <div className="universe" ref={layer} data-launch={launch}
      style={{ animationDelay: hold + 'ms', animationDuration: (5000 - hold) + 'ms' }}
      onClick={skip} onAnimationEnd={event => {
        if (event.target === layer.current) onExited();
      }}>
      <svg viewBox="0 0 356 356" role="img" aria-label="369 The Universe Within">
        <circle className="universe-wave" cx="178" cy="178" r="109" />
        <circle className="universe-wave secondary" cx="178" cy="178" r="109" />
        {orbits.map(({ radius, angle, seconds, size, color, reverse }, i) => (
          <g key={radius} transform={'rotate(' + angle + ' 178 178)'}>
            <circle cx="178" cy="178" r={radius} fill="none" stroke="#f3e9d4"
              strokeWidth=".9" opacity={[.29, .25, .2][i]} />
            <g className="universe-particle" style={{
              animationDuration: seconds + 's', animationDirection: reverse ? 'reverse' : 'normal',
              color,
            }}>
              <circle cx="178" cy={178 - radius} r={size} fill="currentColor" />
            </g>
          </g>
        ))}
        <text className="universe-number" x="179.5" y="196.5" textAnchor="middle">369</text>
        <text className="universe-caption" x="179.8" y="326" textAnchor="middle">THE UNIVERSE WITHIN</text>
      </svg>
    </div>
  );
}
