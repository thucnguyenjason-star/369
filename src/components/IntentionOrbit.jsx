import { Star } from './CelestialGlyph';

function Ring({ total, count, radius }) {
  const step = 360 / total;
  const filled = Math.min(count, total);
  return (
    <g className="intention-ring">
      <circle cx="120" cy="120" r={radius} stroke="currentColor" opacity=".35" />
      <circle className="orbit-arc" cx="120" cy="120" r={radius} pathLength="1"
        strokeDasharray="1" strokeDashoffset={1 - filled / total} transform="rotate(-90 120 120)" />
      {Array.from({ length: total }, (_, i) => (
        <g key={i} transform={'rotate(' + i * step + ' 120 120)'}>
          <circle className={i < filled ? 'orbit-point lit' : 'orbit-point'}
            cx="120" cy={120 - radius} r="4.2" />
        </g>
      ))}
      <g className="orbit-cursor" style={{ transform: 'rotate(' + filled * step + 'deg)' }}>
        <circle cx="120" cy={120 - radius} r="9" stroke="currentColor" />
        <circle cx="120" cy={120 - radius} r="3" fill="currentColor" />
      </g>
    </g>
  );
}

export default function IntentionOrbit({ target, count, pending }) {
  const complete = count >= target;
  const current = count + 1;
  return (
    <div className="intention-orbit" data-complete={complete}
      role="status" aria-atomic="true">
      <span className="sr-only">{complete ? 'Session complete' : 'Repetition ' + current + ' of ' + target}</span>
      <svg viewBox="0 0 240 240" fill="none" aria-hidden="true">
        <circle cx="120" cy="120" r="109" stroke="currentColor" strokeDasharray="1 5" opacity=".28" />
        <Ring total={target} count={count} radius={94} />
        {complete && !pending && (
          <g className="orbit-bloom">
            <circle cx="120" cy="120" r="90" />
            <circle cx="120" cy="120" r="90" />
            <g className="orbit-star"><Star center={120} scale={2} /></g>
          </g>
        )}
      </svg>
      {!complete && (
        <div className="orbit-number" aria-hidden="true">
          <strong key={current}>{current}</strong>
          <span>of {target}</span>
        </div>
      )}
    </div>
  );
}
