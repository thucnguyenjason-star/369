import './CelestialGlyph.css';

export function Star({ scale = 1, center = 16 }) {
  return (
    <path transform={`translate(${center} ${center}) scale(${scale})`} fill="currentColor" stroke="none"
      d="M0-13C2-4.7 4.7-2 13 0 4.7 2 2 4.7 0 13-2 4.7-4.7 2-13 0-4.7-2-2-4.7 0-13Z" />
  );
}

const symbols = {
  back: (
    <>
      <path opacity=".55" d="M5 8a13.5 13.5 0 1 0 22 0" />
      <circle cx="27" cy="8" r="1.8" fill="currentColor" stroke="none" />
      <path className="glyph-detail" d="M24 16H7m5.5-5.5L7 16l5.5 5.5" />
    </>
  ),
  submit: (
    <g className="glyph-detail">
      <path d="M8 13 16 2l8 11M16 2q-3.6 14 0 28 3.6-14 0-28Z" />
      <path opacity=".65" d="m11.5 23 2 5m7-5-2 5" />
      <circle cx="16" cy="2.5" r="1.8" fill="currentColor" stroke="none" />
    </g>
  ),
  complete: (
    <>
      <g className="glyph-orbit">
        <circle cx="16" cy="16" r="13.5" opacity=".48" />
        <circle cx="27" cy="5" r="1.6" fill="currentColor" stroke="none" />
      </g>
      <Star scale={.83} />
    </>
  ),
  goal: (
    <>
      <circle cx="16" cy="16" r="12.5" opacity=".52" />
      <g className="glyph-detail">
        <ellipse cx="16" cy="16" rx="16" ry="6.5" transform="rotate(-40 16 16)" />
        <circle cx="28" cy="6" r="2" fill="currentColor" stroke="none" />
      </g>
      <Star scale={.46} />
    </>
  ),
  exit: (
    <>
      <path d="M12 28H5V14a11 11 0 0 1 22 0v14h-7" />
      <path d="M1.5 30h29" opacity=".45" />
      <path className="glyph-detail" d="M16 24V11m-4 4 4-4 4 4" />
    </>
  ),
  gratitude: (
    <>
      <path d="M16 28C-10 12 6-3 16 10 26-3 42 12 16 28Z" />
      <g className="glyph-detail"><Star scale={.4} /></g>
    </>
  ),
};

export default function CelestialGlyph({ name, size = 24, className = '', ...props }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      className={`celestial-glyph glyph-${name} ${className}`} {...props}>
      {symbols[name]}
    </svg>
  );
}
