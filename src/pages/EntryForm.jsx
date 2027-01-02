import GoalSetting from './GoalSetting';
import Landscape from './Landscape';
import IntentionOrbit from '../components/IntentionOrbit';
import './Orbit.css';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, Navigate, useLocation, useOutletContext, useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { fetchLatestGoal, readGoal } from '../lib/goals';
import { mobileViewport, viewportSize, waitForKeyboard } from '../lib/keyboardViewport';
import { localDate } from '../lib/localDate';
import { useSubmitOnEnter } from '../lib/useSubmitOnEnter';
import CelestialGlyph from '../components/CelestialGlyph';

const targets = { morning: 3, afternoon: 6, evening: 9 };

export default function EntryForm({ session, onDailyComplete }) {
  const { period } = useParams();
  if (!['morning', 'afternoon', 'evening'].includes(period)) {
    return <Navigate to="/" replace />;
  }
  return <WritingSession key={period} session={session} period={period} onDailyComplete={onDailyComplete} />;
}

function WritingSession({ session, period, onDailyComplete }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const setFlight = useOutletContext();
  const leaving = useRef(false);
  const textareaRef = useRef(null);
  const restingViewport = useRef(null);
  const blurredAt = useRef(null);
  const fillRequest = useRef(null);
  const userId = session.user.id;
  const [editingGoal, setEditingGoal] = useState(false);
  const [filling, setFilling] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fillError, setFillError] = useState('');
  const pendingWrite = useRef(null);
  const busy = useRef(false);
  const [day, setDay] = useState(localDate);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);

  const [text, setText] = useState('');
  const writingLimit = 2000;
  const submitOnEnter = useSubmitOnEnter();

  function cancelFill() {
    fillRequest.current = null;
    setFilling(false);
    setRevealing(false);
    setFillError('');
  }

  async function fillGoal() {
    if (busy.current || fillRequest.current) return;
    const request = {};
    fillRequest.current = request;
    setFilling(true);
    setFillError('');
    try {
      const { data, error } = await fetchLatestGoal(userId);
      if (fillRequest.current !== request || !textareaRef.current) return;
      if (error && error.code !== 'PGRST116') throw error;
      const goal = readGoal(data).text.trim().normalize('NFC');
      if (!goal) {
        textareaRef.current.blur();
        setEditingGoal(true);
      } else if (goal.length > writingLimit) {
        setFillError('Fill goal supports up to ' + writingLimit + ' characters per repetition.');
      } else if (goal !== text && (!text.trim() || window.confirm('Replace your current writing with your saved goal?'))) {
        setText(goal);
        setRevealing(true);
      }
    } catch {
      if (fillRequest.current === request) setFillError('Could not load your goal. Please try again.');
    } finally {
      if (fillRequest.current === request) {
        fillRequest.current = null;
        setFilling(false);
      }
    }
  }

  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const target = targets[period];
  const complete = !loading && !loadFailed && count >= target;
  const [checkingDay, setCheckingDay] = useState(false);

  // Only a successful final write can trigger the daily cinematic.
  useEffect(() => {
    if (!checkingDay) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function checkDay() {
      let allDone = false;
      try {
        const { data, error } = await supabase.from('entries').select('period,count')
          .eq('user_id', userId).eq('date', day);
        allDone = !error && Object.entries(targets).every(([name, required]) =>
          data?.some(entry => entry.period === name && entry.count >= required)
        );
      } catch {
        // A failed summary read must not turn a successful save into an error.
      }
      if (signal.aborted) return;
      if (allDone && blurredAt.current !== null) {
        await waitForKeyboard(restingViewport.current, blurredAt.current, signal);
        if (signal.aborted) return;
      }
      setCheckingDay(false);
      if (allDone) {
        onDailyComplete();
        navigate('/', { replace: true });
      }
    }
    checkDay();
    return () => controller.abort();
  }, [checkingDay, day, userId, navigate, onDailyComplete]);

  const fetchCurrentProgress = useCallback(() => {
    return supabase.from('entries').select('count')
      .eq('user_id', userId).eq('date', day).eq('period', period).maybeSingle()
      .then(({ data, error }) => {
        if (error && error.code !== 'PGRST116') throw error;
        setCount(data?.count ?? 0);
      })
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));
  }, [period, day, userId]);

  useEffect(() => { fetchCurrentProgress(); }, [fetchCurrentProgress]);

  function retryProgress() {
    setLoading(true);
    setLoadFailed(false);
    return fetchCurrentProgress();
  }

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (text.trim()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [text]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content || busy.current || count >= target) return;

    cancelFill();
    const today = localDate();
    if (today !== day) {
      pendingWrite.current = null;
      setLoading(true);
      setDay(today);
      setErrorMessage('A new day has started. Review your writing and submit again.');
      return;
    }

    if (pendingWrite.current?.content !== content || pendingWrite.current?.count !== count) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      const id = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
      pendingWrite.current = { content, count, id };
    }

    busy.current = true;
    setSaving(true);
    setErrorMessage('');
    if (isLast && mobileViewport()) {
      blurredAt.current = performance.now();
      textareaRef.current?.blur();
    } else {
      textareaRef.current?.focus();
    }
    try {
      const { data, error } = await supabase.rpc('save_369_writing', {
        p_date: day,
        p_period: period,
        p_expected: count,
        p_content: content,
        p_request: pendingWrite.current.id,
      });
      if (error) throw error;
      pendingWrite.current = null;
      if (data === null) {
        setErrorMessage('Progress changed on another device. Review the updated session.');
        await retryProgress();
        return;
      }
      if (data === target) setCheckingDay(true);
      setSubmitted(true);
      setCount(data);
      setText('');
    } catch (error) {
      console.error('Error saving writing:', error.message);
      setErrorMessage('Could not save your writing. Your text is still here. Try again.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  function returnHome(event) {
    if (event.currentTarget.tagName === 'A' &&
        (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    event.preventDefault();
    if (leaving.current || saving) return;
    if (text.trim() && !window.confirm('You have unsaved text. Are you sure you want to leave?')) return;
    leaving.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigate('/');
    } else {
      setFlight({ source: pathname, target: '/' });
    }
  }

  const isLast = count + 1 === target;

  return (
    <div className="intention" data-period={period}>
      <Landscape period={period} />
      {editingGoal && <GoalSetting session={session} onDismiss={() => setEditingGoal(false)} />}
      <header className="intention-header">
        <button type="button" aria-label="Back to dashboard" disabled={saving} onClick={returnHome}>
          <CelestialGlyph name="back" size={22} />
        </button>
        <h1>{period} session</h1>
      </header>
      <div className="intention-stage">
        {loadFailed ? (
          <p role="alert">Could not load this session.{' '}
            <button className="underline" onClick={retryProgress}>Try again</button>
          </p>
        ) : loading ? (
          <p role="status">Loading session...</p>
        ) : (
          <>
            <IntentionOrbit target={target} count={count} pending={checkingDay} />
            {complete ? !checkingDay && (
              <section className="intention-finish" role="status">
                <h2>Your circle is complete.</h2>
                <p>{target} of {target} repetitions completed today</p>
                <Link to="/" aria-label="Return to Home" onClick={returnHome}>
                  <CelestialGlyph name="back" size={30} />
                  Return
                </Link>
              </section>
            ) : (
              <form onSubmit={handleSubmit} className="steps-writing-panel">
                {errorMessage && <p role="alert">{errorMessage}</p>}
                {fillError && <p role="alert">{fillError}</p>}
                <div className="steps-writing-field">
                  <textarea
                    className={revealing ? 'affirmation-reveal' : undefined}
                    onAnimationEnd={() => setRevealing(false)}
                    aria-label="Your writing"
                    maxLength={writingLimit}
                    onFocus={event => {
                      if (busy.current && isLast && mobileViewport()) {
                        event.currentTarget.blur();
                        return;
                      }
                      restingViewport.current = viewportSize();
                    }}
                    readOnly={saving}
                    ref={textareaRef}
                    value={text}
                    onChange={event => {
                      cancelFill();
                      setText(event.target.value);
                    }}
                    {...submitOnEnter}
                    enterKeyHint={isLast ? "done" : "send"}
                    placeholder="Write your affirmation..."
                    required
                  />
                </div>

                <div className="steps-writing-footer">
                  <span className="steps-writing-hint">Shift + Enter for a new line</span>
                  <button type="button" className="affirmation-action" title="Fill goal" aria-label="Fill goal"
                    disabled={saving || filling} onClick={fillGoal}>
                    <CelestialGlyph name="goal" size={21} />
                  </button>
                  <button type="submit" className="affirmation-action"
                    title={isLast ? 'Complete session' : 'Submit affirmation'}
                    aria-label={saving ? 'Saving affirmation' : isLast ? 'Complete session' : 'Submit affirmation'}
                    disabled={saving || !text.trim()}
                    onPointerDown={event => event.preventDefault()}
                    onMouseDown={event => event.preventDefault()}>
                    <CelestialGlyph name="submit" size={22}
                      className={submitted ? 'affirmation-sent' : undefined}
                      onAnimationEnd={() => setSubmitted(false)} />
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
