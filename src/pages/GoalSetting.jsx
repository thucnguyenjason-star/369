import { useState, useLayoutEffect, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Orbit, X } from 'lucide-react';
import { fetchLatestGoal, readGoal } from '../lib/goals';
import { supabase } from '../lib/supabase';
import { viewportSize } from '../lib/keyboardViewport';
import './GoalSetting.css';

export default function GoalSetting({ session, onDismiss }) {
  const navigate = useNavigate();
  const userId = session.user.id;
  const dialog = useRef(null);
  const heading = useRef(null);
  const busy = useRef(false);
  const [record, setRecord] = useState(null);
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const changed = record && content !== record.text;
  const canSave = changed && content.trim() && !saving;

  useLayoutEffect(() => {
    const element = dialog.current;
    const view = window.visualViewport;
    function fit() {
      const { height, width, top, left } = viewportSize();
      Object.assign(element.style, {
        top: top + 'px', left: left + 'px', height: height + 'px', width: width + 'px',
      });
      element.style.setProperty('--goal-height', height + 'px');
      element.dataset.compact = height < 490;
    }
    fit();
    element.showModal();
    heading.current.focus({ preventScroll: true });
    view?.addEventListener('resize', fit);
    view?.addEventListener('scroll', fit);
    window.addEventListener('resize', fit);
    return () => {
      view?.removeEventListener('resize', fit);
      view?.removeEventListener('scroll', fit);
      window.removeEventListener('resize', fit);
      element.close();
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data, error } = await fetchLatestGoal(userId);
        if (error && error.code !== 'PGRST116') throw error;
        if (!active) return;
        const goal = readGoal(data);
        setRecord({ ...goal, id: data?.id });
        setContent(goal.text);
      } catch {
        if (active) setError('Could not load your goal.');
      }
    }
    load();
    return () => { active = false; };
  }, [userId, attempt]);

  function dismiss() {
    if (onDismiss) onDismiss();
    else navigate('/');
  }

  function cancel() {
    if (!busy.current && (!changed || window.confirm('Discard unsaved changes?'))) dismiss();
  }

  async function save(event) {
    event.preventDefault();
    if (!canSave || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      // Preserve legacy images, metadata and additional slides.
      const slides = [...record.slides];
      slides[0] = { url: null, ...slides[0], text: content };
      const payload = { user_id: userId, goal_text: content, bg_image_url: JSON.stringify(slides) };
      const table = supabase.from('goals');
      const { error } = record.id
        ? await table.update(payload).eq('id', record.id)
        : await table.insert([payload]).select().single();
      if (error) throw error;
      dismiss();
    } catch {
      setError('Could not save your goal. Please try again.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="goal-veil" aria-labelledby="goal-title"
      onCancel={event => { event.preventDefault(); cancel(); }}>
      <form className="goal-glass" onSubmit={save}>
        <header>
          <Orbit size={23} strokeWidth={1.3} aria-hidden="true" />
          <p>THE INTENTION</p>
          <h2 ref={heading} tabIndex={-1} id="goal-title">Your Goal.</h2>
          <span>What are you calling into your life?</span>
        </header>
        {record ? (
          <textarea aria-label="Your goal" value={content} onChange={e => setContent(e.target.value)}
            readOnly={saving} required />
        ) : !error && <p role="status">Loading goal…</p>}
        {error && <p role="alert">{error} {!record && (
          <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }}>Retry</button>
        )}</p>}
        <footer>
          <span>Your intention, your universe.</span>
          <button type="button" aria-label="Cancel editing" title="Cancel" disabled={saving} onClick={cancel}>
            <X size={19} strokeWidth={1.65} aria-hidden="true" />
          </button>
          <button type="submit" aria-label={saving ? 'Saving goal' : 'Save goal'} title="Save goal" disabled={!canSave}>
            <Check size={22} strokeWidth={1.65} aria-hidden="true" />
          </button>
        </footer>
      </form>
    </dialog>
  );
}
