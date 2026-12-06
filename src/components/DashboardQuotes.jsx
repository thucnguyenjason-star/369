import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import './DashboardQuotes.css';

const rotationMs = 10_000;

function loadQuotes(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? saved.filter((quote) => typeof quote === 'string' && quote.trim()) : [];
  } catch {
    return [];
  }
}

export default function DashboardQuotes({ userId }) {
  const key = 'steps369.quotes.' + userId;
  const [quotes, setQuotes] = useState(() => loadQuotes(key));
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const input = useRef(null);
  const active = quotes.length ? index % quotes.length : 0;

  useEffect(() => {
    if (quotes.length < 2) return;
    const timer = window.setTimeout(() => {
      setIndex((active + 1) % quotes.length);
    }, rotationMs);
    return () => window.clearTimeout(timer);
  }, [active, quotes]);

  function persist(next, nextIndex) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setQuotes(next);
      setIndex(nextIndex);
      setError('');
      return true;
    } catch {
      setError('Could not save quotes in this browser.');
      return false;
    }
  }

  function save(event) {
    event.preventDefault();
    const value = draft.trim();
    if (!value) return;
    const next = [...quotes];
    const position = editing ?? next.length;
    next[position] = value;
    if (persist(next, position)) {
      setEditing(null);
      setDraft('');
    }
  }

  return (
    <>
      <div className="steps-quote-spot">
        {quotes.length > 0 && <blockquote key={active}>{quotes[active]}</blockquote>}
      </div>
      <button type="button" className="steps-quote-add" aria-label="Manage quotes" title="Manage quotes"
        onClick={() => {
          setEditing(null);
          setDraft('');
          setError('');
          dialog.current.showModal();
        }}>
        <Plus size={24} aria-hidden="true" />
      </button>

      <dialog ref={dialog} className="steps-goal-dialog steps-quote-dialog" aria-labelledby="steps-quotes-title">
        <div className="steps-quote-heading">
          <h2 id="steps-quotes-title">Quotes</h2>
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close quotes">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={save}>
          <label htmlFor="steps-quote-input">{editing === null ? 'New quote' : 'Edit quote'}</label>
          <textarea id="steps-quote-input" ref={input} value={draft} onChange={(event) => setDraft(event.target.value)}
            rows={3} maxLength={600} required />
          <div className="steps-quote-controls">
            {editing !== null && (
              <button type="button" onClick={() => { setEditing(null); setDraft(''); }}>Cancel</button>
            )}
            <button type="submit" disabled={!draft.trim()} aria-label={editing === null ? 'Add quote' : 'Save quote'}>
              <Check size={20} aria-hidden="true" />
            </button>
          </div>
        </form>
        {error && <p role="alert">{error}</p>}
        {quotes.length > 0 && (
          <ul className="steps-quote-list">
            {quotes.map((quote, position) => (
              <li key={position}>
                <p>{quote}</p>
                <button type="button" aria-label={'Edit quote ' + (position + 1)} onClick={() => {
                  setEditing(position);
                  setDraft(quote);
                  input.current.focus();
                }}><Pencil size={18} aria-hidden="true" /></button>
                <button type="button" aria-label={'Delete quote ' + (position + 1)} onClick={() => {
                  if (!window.confirm('Delete this quote?')) return;
                  const next = quotes.filter((_, item) => item !== position);
                  const nextIndex = Math.max(0, Math.min(active - (position < active ? 1 : 0), next.length - 1));
                  if (!persist(next, nextIndex)) return;
                  if (editing === position) {
                    setEditing(null);
                    setDraft('');
                  } else if (editing !== null && editing > position) {
                    setEditing(editing - 1);
                  }
                }}><Trash2 size={18} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </>
  );
}
