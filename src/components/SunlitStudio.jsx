import './SunlitStudio.css';

// One branch silhouette, projected at different distances on either side.
function Branch({ side }) {
  return (
    <svg className={'studio-branch ' + side} viewBox="0 0 152 360" fill="currentColor">
      <path d="M-14 350 Q75 180 21 7" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M40 97 C-14 90 -32 78 -55 21 C-8 31 26 48 40 97Z
               M42 158 C47 107 84 77 126 56 C119 105 97 138 42 158Z
               M35 211 C-4 202 -41 166 -46 123 C-3 136 21 160 35 211Z
               M15 280 C34 223 74 196 115 185 C100 234 69 267 15 280Z" />
    </svg>
  );
}

// Staggered phases keep the light populated from the first frame.
const motes = Array.from({ length: 18 }, (_, i) => ({
  left: (12 + (i * 31) % 76) + '%',
  top: (5 + (i * 37) % 84) + '%',
  animationDelay: -(i * 7.3) + 's',
  animationDuration: (16 + (i * 7) % 13) + 's',
}));

export default function SunlitStudio() {
  return (
    <div className="sunlit-studio" aria-hidden="true">
      <div className="studio-light">
        {[0, 1, 2].map(beam => (
          <div className="studio-beam" key={beam}>
            {motes.slice(beam * 6, beam * 6 + 6).map((style, i) => <i key={i} style={style} />)}
          </div>
        ))}
      </div>
      <Branch side="left" />
      <Branch side="right" />
    </div>
  );
}
