import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Measure the actual loaded font and line breaks. Only this preview is shortened.
function Handwriting({ text }) {
  const preview = useRef(null);
  useLayoutEffect(() => {
    const node = preview.current;
    const frame = node.parentElement;
    function fit() {
      if (!frame.clientWidth) return;
      const fits = () => node.scrollHeight <= frame.clientHeight && node.scrollWidth <= frame.clientWidth;
      let size = Math.min(32, Math.max(20, Math.round(frame.clientWidth * .23)));
      const minimum = frame.clientWidth < 110 ? 16 : 19;
      node.textContent = text;
      node.style.fontSize = size + 'px';
      while (!fits() && size > minimum) node.style.fontSize = --size + 'px';
      if (fits()) return;

      // Keep combining accents and emoji together at the cut.
      const parts = typeof Intl.Segmenter === 'function'
        ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), item => item.segment)
        : Array.from(text);
      const shorten = length => parts.slice(0, length).join('').trimEnd() + '...';
      let low = 0, high = parts.length;
      while (low + 1 < high) {
        const mid = Math.floor((low + high) / 2);
        node.textContent = shorten(mid);
        if (fits()) low = mid;
        else high = mid;
      }
      node.textContent = shorten(low);
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [text]);
  return <span className="memory-ink" ref={preview} />;
}

export function Moment({ position, numeral, text, developing, onRead }) {
  const label = 'Moment ' + numeral;
  const filled = text !== undefined;
  return (
    <button type="button" className="memory-print" data-tone={position} data-developing={developing}
      disabled={!filled} onClick={onRead} aria-label={filled ? 'Read ' + label : label}>
      <span className="memory-paper">
        {filled ? <span className="memory-frame"><Handwriting text={text.normalize('NFC')} /></span> : numeral}
      </span>
      <span className="memory-caption">{label}</span>
    </button>
  );
}

export function OpenMoment({ position, label, text, onClose }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    element.querySelector("h2").focus({ preventScroll: true });
    return () => element.close();
  }, []);
  return (
    <dialog className="open-moment" ref={dialog} data-tone={position} aria-labelledby="memory-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <header>
        <h2 id="memory-title" tabIndex={-1}>{label}</h2>
        <button type="button" title="Close" aria-label="Close moment" onClick={onClose}><X size={20} /></button>
      </header>
      <p tabIndex={0}>{text.normalize('NFC')}</p>
    </dialog>
  );
}
