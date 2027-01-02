import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Check, Plus, Pencil, Trash2, X } from 'lucide-react';
import { readQuotes, writeQuotes } from '../lib/dashboardQuotes';
import { viewportSize } from '../lib/keyboardViewport';
import './DashboardQuotes.css';

const emptyQuotes = [];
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
  const [record, setRecord] = useState(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const busy = useRef(false);
  const quotes = record?.quotes ?? emptyQuotes;
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const input = useRef(null);
  const heading = useRef(null);
  const addButton = useRef(null);
  const [composing, setComposing] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const view = window.visualViewport;
    function fit() {
      const { top, left, height, width } = viewportSize();
      Object.assign(dialog.current.style, {
        top: top + 'px', left: left + 'px', height: height + 'px', width: width + 'px',
      });
      dialog.current.dataset.compact = height < 490;
    }
    fit();
    view?.addEventListener('resize', fit);
    view?.addEventListener('scroll', fit);
    window.addEventListener('resize', fit);
    return () => {
      view?.removeEventListener('resize', fit);
      view?.removeEventListener('scroll', fit);
      window.removeEventListener('resize', fit);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    if (composing) input.current.focus({ preventScroll: true });
    else if (dialog.current.contains(document.activeElement) && document.activeElement !== heading.current) {
      addButton.current.focus({ preventScroll: true });
    }
  }, [open, composing]);

  const active = quotes.length ? index % quotes.length : 0;

  useEffect(() => {
    if (quotes.length < 2) return;
    const timer = window.setTimeout(() => {
      setIndex((active + 1) % quotes.length);
    }, rotationMs);
    return () => window.clearTimeout(timer);
  }, [active, quotes]);

  useEffect(() => {
    let activeRequest = true;
    async function load() {
      try {
        const { data, error } = await readQuotes(userId);
        if (error) throw error;
        if (!activeRequest) return;
        const legacy = loadQuotes(key);
        let nextRecord = data;
        if (legacy.length) {
          const merged = [...(data?.quotes ?? [])];
          for (const quote of legacy) {
            if (!merged.includes(quote)) merged.push(quote);
          }
          if (merged.length !== data?.quotes.length) {
            const saved = await writeQuotes(userId, merged, data?.revision ?? null);
            if (saved.error || !saved.data) throw saved.error ?? new Error('Quotes changed');
            nextRecord = saved.data;
          }
          // Remove the old copy only after all local quotes are in Supabase.
          try { localStorage.removeItem(key); } catch { /* Storage may be restricted. */ }
        }
        if (activeRequest) {
          setRecord(nextRecord);
          setReady(true);
        }
      } catch {
        if (activeRequest) setError('Could not load or import quotes. Try again.');
      }
    }

    load();
    return () => { activeRequest = false; };
  }, [userId, key, attempt]);

  async function persist(next, nextIndex) {
    if (!ready || busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      const { data, error } = await writeQuotes(userId, next, record?.revision ?? null);
      if (error && error.code !== '23505') throw error;
      if (!data) {
        setEditing(null);
        setReady(false);
        setError('Quotes changed on another device. Review the updated list before saving again.');
        setAttempt((value) => value + 1);
        return false;
      }
      setRecord(data);
      setIndex(nextIndex);
      setError('');
      return true;
    } catch {
      setError('Could not save quotes to Supabase. Try again.');
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    const value = draft.trim();
    if (!value) return;
    const next = [...quotes];
    const position = editing ?? next.length;
    next[position] = value;
    if (await persist(next, position)) {
      endEdit();
    }
  }

  function openBook() {
    if (ready) setError('');
    setOpen(true);
    dialog.current.showModal();
    heading.current.focus({ preventScroll: true });
  }

  function startEdit(position) {
    setEditing(position);
    setDraft(quotes[position] ?? '');
    setComposing(true);
  }

  function endEdit() {
    setComposing(false);
    setEditing(null);
    setDraft('');
    if (ready) setError('');
  }

  async function remove(position) {
    if (!window.confirm('Delete this reflection?')) return;
    const next = quotes.filter((_, item) => item !== position);
    const nextIndex = Math.max(0, Math.min(active - (position < active ? 1 : 0), next.length - 1));
    await persist(next, nextIndex);
  }

  return (
    <>
      <div className="steps-quote-spot" role="button" tabIndex={0} aria-haspopup="dialog"
        aria-labelledby="reflection-label reflection-text" onClick={openBook}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (!event.repeat) openBook();
          }
        }}>
        <span id="reflection-label" className="reflection-label">Daily reflection</span>
        {quotes.length ? (
          <blockquote id="reflection-text" key={active} className={quotes[active].length > 140 ? 'long-quote' : undefined}>{quotes[active]}</blockquote>
        ) : (
          <>
            <blockquote id="reflection-text">And, when you want something, all the universe conspires in helping you to achieve it.</blockquote>
            <cite>Paulo Coelho</cite>
          </>
        )}
      </div>

      <dialog ref={dialog} className="wisdom-veil" aria-labelledby="wisdom-title"
        onClose={() => { setOpen(false); endEdit(); }}
        onCancel={event => {
          if (saving || composing) event.preventDefault();
          if (composing && !saving) endEdit();
        }}>
        <section className="wisdom-book" data-writing={composing}>
          <button className="wisdom-close" type="button" title="Close" aria-label="Close reflections"
            disabled={saving} onClick={() => dialog.current.close()}><X size={19} /></button>
          <header>
            <BookOpen size={22} strokeWidth={1.4} aria-hidden="true" />
            <p>THE BOOK OF WISDOM</p>
            <h2 id="wisdom-title" ref={heading} tabIndex={-1}>Daily Reflection.</h2>
            <span>Words to carry with you.</span>
          </header>
          {error && <p role="alert">{error} {!ready && (
            <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }}>Retry</button>
          )}</p>}
          {!ready && !error && <p role="status">Loading reflections…</p>}
          <ul className="wisdom-list" aria-label="Saved reflections">
            {quotes.map((quote, position) => (
              <li key={position}>
                <p>{quote}</p>
                <button type="button" title="Edit" aria-label={'Edit reflection ' + (position + 1)}
                  disabled={saving || !ready || composing} onClick={() => startEdit(position)}>
                  <Pencil size={17} strokeWidth={1.55} />
                </button>
                <button type="button" title="Delete" aria-label={'Delete reflection ' + (position + 1)}
                  disabled={saving || !ready || composing} onClick={() => remove(position)}>
                  <Trash2 size={17} strokeWidth={1.55} />
                </button>
              </li>
            ))}
          </ul>
          <div className="wisdom-editor" inert={!composing}>
            <form onSubmit={save}>
              <textarea ref={input} aria-label={editing === null ? 'New reflection' : 'Edit reflection'}
                value={draft} onChange={event => setDraft(event.target.value)}
                rows={3} maxLength={600} required readOnly={saving || !ready} />
              <div>
                <button type="button" title="Cancel" aria-label="Cancel" disabled={saving} onClick={endEdit}>
                  <X size={19} />
                </button>
                <button type="submit" title="Save reflection" aria-label="Save reflection"
                  disabled={saving || !ready || !draft.trim()}><Check size={20} /></button>
              </div>
            </form>
          </div>
          <button ref={addButton} type="button" className="wisdom-add" disabled={saving || !ready}
            onClick={() => startEdit(null)}>
            <Plus size={15} strokeWidth={1.6} /> New reflection
          </button>
        </section>
      </dialog>
    </>
  );
}
