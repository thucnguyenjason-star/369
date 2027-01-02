import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CelestialGlyph from '../components/CelestialGlyph';
import { supabase } from '../lib/supabase';
import { localDate } from '../lib/localDate';
import { useSubmitOnEnter } from '../lib/useSubmitOnEnter';
import { gratitudeTarget, readGratitude, writeGratitude } from '../lib/gratitude';
import SunlitStudio from '../components/SunlitStudio';
import { Moment, OpenMoment } from '../components/Moment';
import { mobileViewport, viewportSize, waitForKeyboard } from '../lib/keyboardViewport';
import { setLandscapeTint } from '../lib/browserEdges';
import './GratefulForm.css';

const numerals = ['I', 'II', 'III'];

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
  const submitOnEnter = useSubmitOnEnter();
  const resting = useRef(null);
  const keyboard = useRef(null);
  const [developing, setDeveloping] = useState(null);
  const [reading, setReading] = useState(null);

  useEffect(() => () => {
    keyboard.current?.abort();
    if (!document.querySelector('.rhythm-landscape')) setLandscapeTint();
  }, []);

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
  const complete = lines.length >= gratitudeTarget;
  const last = lines.length === gratitudeTarget - 1;
  async function submit(event) {
    event.preventDefault();
    if (!current || current.error || busy.current || !text.trim() || lines.length >= gratitudeTarget) return;
    const today = localDate();
    if (day !== today) {
      setDeveloping(null);
      setDay(today);
      setNotice('A new day has started. Review your entry and submit again.');
      return;
    }
    busy.current = true;
    setSaving(true);
    setNotice('');
    const dismiss = last && mobileViewport() && !!resting.current;
    if (last) field.current.blur();
    const blurredAt = performance.now();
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
      if (dismiss) {
        const controller = new AbortController();
        keyboard.current = controller;
        await waitForKeyboard(resting.current, blurredAt, controller.signal);
        if (controller.signal.aborted) return;
      }
      setDeveloping(lines.length);
      setRecord({ day, data });
      setText('');
    } catch {
      setNotice('Could not save. Your text is still here.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function confirmLeave(event) {
    if (saving || (text.trim() && !window.confirm('Leave without saving this entry?'))) event.preventDefault();
  }

  return (
    <div className="gratitude-gallery">
      <SunlitStudio />
      <header className="gallery-bar">
        <Link to="/" aria-label="Back to Home" onClick={confirmLeave}>
          <CelestialGlyph name="back" size={22} />
        </Link>
        <span>Gratitude</span>
        <span aria-live="polite">{String(Math.min(lines.length + 1, gratitudeTarget)).padStart(2, '0')} / 03</span>
      </header>
      <section className="gallery-page">
        <h1>A collection of good things.</h1>
        <p>Three moments. One beautiful day.</p>
        <div className="memory-shelf">
          {numerals.map((number, i) => (
            <Moment key={number} position={i} numeral={number} text={lines[i]} developing={developing === i}
              onRead={() => setReading(i)} />
          ))}
        </div>
        {reading !== null && <OpenMoment position={reading} label={'Moment ' + numerals[reading]} text={lines[reading]} onClose={() => setReading(null)} />}
        <div className="gallery-bottom">
          {!current ? <p role="status">Loading gratitude…</p> : current.error ? (
            <p role="alert">Could not load gratitude.{' '}
              <button onClick={() => setAttempt(value => value + 1)}>Try again</button>
            </p>
          ) : (
            <>
              {notice && <p role="alert">{notice}</p>}
              {(!complete || developing === gratitudeTarget - 1) && (
                <div className="memory-writing" inert={complete} data-finished={complete}>
                  <p>Find beauty in the everyday.</p>
                  <form onSubmit={submit}>
                    <textarea ref={field} value={text} onChange={event => setText(event.target.value)}
                      readOnly={saving} required aria-label="Gratitude" placeholder="Today, I am grateful for..."
                      onFocus={event => {
                        if (last && busy.current) event.currentTarget.blur();
                        else resting.current = viewportSize();
                      }}
                      enterKeyHint={last ? 'done' : 'send'} {...submitOnEnter} />
                    <footer>
                      <span>Moment {numerals[Math.min(lines.length, gratitudeTarget - 1)]}</span>
                      <button type="submit" disabled={saving || !text.trim()} title="Save moment"
                        aria-label={saving ? 'Saving moment' : 'Save moment'}
                        onPointerDown={event => { if (document.activeElement === field.current) event.preventDefault(); }}>
                        <CelestialGlyph name="submit" size={21} />
                      </button>
                    </footer>
                  </form>
                </div>
              )}
              {complete && (
                <div className="gallery-finished" role="status">
                  <p>Small moments. A meaningful life.</p>
                  <Link to="/">Return to Home <CelestialGlyph name="back" size={17} /></Link>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
