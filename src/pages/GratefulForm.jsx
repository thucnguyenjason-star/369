import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { localDate } from '../lib/localDate';
import { gratitudeTarget, readGratitude, writeGratitude } from '../lib/gratitude';
import TaskComplete from '../components/TaskComplete';

export default function GratefulForm({ session }) {
  const userId = session.user.id;
  const [day, setDay] = useState(localDate);
  const [record, setRecord] = useState(null);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  const busy = useRef(false);
  const field = useRef(null);

  useEffect(() => {
    let active = true;
    supabase.from('gratitudes').select('content').eq('user_id', userId).eq('date', day).maybeSingle()
      .then(({ data, error }) => {
        if (active) setRecord({ day, data, error });
      });
    return () => { active = false; };
  }, [day, userId, attempt]);

  const current = record?.day === day ? record : null;
  const lines = readGratitude(current?.data?.content);
  async function submit(event) {
    event.preventDefault();
    if (!current || current.error || busy.current || !text.trim() || lines.length >= gratitudeTarget) return;
    const today = localDate();
    if (day !== today) {
      setDay(today);
      setNotice('A new day has started. Review your entry and submit again.');
      return;
    }
    busy.current = true;
    setSaving(true);
    setNotice('');
    const content = writeGratitude([...lines, text.trim()]);
    try {
      const query = current.data
        ? supabase.from('gratitudes').update({ content }).eq('user_id', userId).eq('date', day).eq('content', current.data.content)
        : supabase.from('gratitudes').insert({ user_id: userId, date: day, content });
      const { data, error } = await query.select('content').maybeSingle();
      if (error && error.code !== '23505') throw error;
      if (!data) {
        setRecord(null);
        setAttempt((value) => value + 1);
        setNotice('Your progress changed on another device. Review it and try again.');
        return;
      }
      setRecord({ day, data });
      setText('');
    } catch {
      setNotice('Could not save. Your text is still here.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  if (!current) return <p role="status">Loading gratitude…</p>;
  if (current.error) return <p role="alert">Could not load gratitude.{' '}
    <button onClick={() => setAttempt((value) => value + 1)}>Try again</button>
  </p>;
  if (lines.length >= gratitudeTarget) {
    return <TaskComplete title="Gratitude completed" detail="3 of 3 entries completed today" />;
  }

  return (
    <div className="steps-editor">
      <div className="steps-day-heading">
        <h1 className="flex items-center gap-2"><Heart size={22} /> Gratitude</h1>
        <span className="text-sm text-neutral-600">{lines.length + 1} / {gratitudeTarget}</span>
      </div>
      <progress className="steps-gratitude-progress" value={lines.length} max={gratitudeTarget} aria-label="Gratitude progress" />
      {notice && <p role="alert">{notice}</p>}
      <form onSubmit={submit} className="steps-writing-panel">
        <div className="steps-writing-field">
          <textarea ref={field} value={text} onChange={(event) => setText(event.target.value)}
            readOnly={saving} required aria-label="Gratitude" placeholder="What are you grateful for?"
            enterKeyHint="send" onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form.requestSubmit();
              }
            }} />
        </div>
        <div className="steps-writing-footer">
          <Link to="/" className="steps-writing-submit" onClick={(event) => {
            if (saving || (text.trim() && !window.confirm('Leave without saving this entry?'))) event.preventDefault();
          }}>Back</Link>
          <button type="submit" className="steps-writing-submit" disabled={saving || !text.trim()}
            onPointerDown={(event) => { if (document.activeElement === field.current) event.preventDefault(); }}>
            {saving ? 'Saving…' : lines.length === gratitudeTarget - 1 ? 'Complete Gratitude' : 'Submit #' + (lines.length + 1)}
          </button>
        </div>
      </form>
    </div>
  );
}
