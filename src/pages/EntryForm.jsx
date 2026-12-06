import TaskComplete from '../components/TaskComplete';
import { useState, useEffect, useRef } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { fetchLatestGoal, readGoal } from '../lib/goals';
import { localDate } from '../lib/localDate';
import { ChevronLeft, Check, Sun, Sunset, Moon } from 'lucide-react';

export default function EntryForm({ session }) {
  const { period } = useParams();
  if (!['morning', 'afternoon', 'evening'].includes(period)) {
    return <Navigate to="/" replace />;
  }
  return <WritingSession key={period} session={session} period={period} />;
}

function WritingSession({ session, period }) {
  const navigate = useNavigate();
  const textareaRef = useRef(null);
  const guideRef = useRef(null);
  const userId = session.user.id;
  const [goal, setGoal] = useState('');
  const pendingWrite = useRef(null);
  const busy = useRef(false);
  const [day, setDay] = useState(localDate);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);

  const [text, setText] = useState('');
  const typed = text.normalize('NFC');
  const writingLimit = 2000;
  const goalTooLong = goal.length > writingLimit;
  const remainingGoal = goal.startsWith(typed) ? goal.slice(typed.length) : '';

  useEffect(() => {
    let active = true;
    fetchLatestGoal(userId).then(({ data, error }) => {
      if (active) setGoal(error ? '' : readGoal(data).text.trim().normalize('NFC'));
    });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    if (guideRef.current && textareaRef.current) {
      guideRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }, [text, remainingGoal]);

  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const targets = { morning: 3, afternoon: 6, evening: 9 };
  const target = targets[period] || 3;

  const themes = {
    morning: {
      title: 'Morning Session',
      icon: Sun,
    },
    afternoon: {
      title: 'Afternoon Session',
      icon: Sunset,
    },
    evening: {
      title: 'Evening Session',
      icon: Moon,
    },
  };

  const theme = themes[period] || themes.morning;
  const PeriodIcon = theme.icon;

  useEffect(() => {
    fetchCurrentProgress();
  }, [period, day]);

  const fetchCurrentProgress = async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const { data, error } = await supabase
        .from('entries')
        .select('count')
        .eq('user_id', session.user.id)
        .eq('date', day)
        .eq('period', period)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      setCount(data?.count ?? 0);
    } catch (error) {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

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

    const today = localDate();
    if (today !== day) {
      pendingWrite.current = null;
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
    textareaRef.current?.focus();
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
        await fetchCurrentProgress();
        return;
      }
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

  if (loadFailed) {
    return <div className="p-4" role="alert">Could not load this session.{' '}
      <button className="underline" onClick={fetchCurrentProgress}>Try again</button>
    </div>;
  }

  if (loading) {
    return <div className="p-8 text-center text-slate-400 font-normal">Loading session...</div>;
  }

  function confirmLeave() {
    return !saving && (!text.trim() || window.confirm('You have unsaved text. Are you sure you want to leave?'));
  }

  if (count >= target) {
    return <TaskComplete title={theme.title + " completed"} detail={`${target} of ${target} repetitions completed today`} />;
  }

  const isLast = count + 1 === target;

  return (
    <div className="steps-editor">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            aria-label="Back to dashboard"
            disabled={saving}
            onClick={() => {
              if (confirmLeave()) navigate('/');
            }}
            className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors shrink-0 active:scale-95"
          >
            <ChevronLeft size={24} strokeWidth={2.5} />
          </button>
          <div className="flex items-center gap-2">
            <PeriodIcon size={26} className="text-neutral-900" strokeWidth={2.5} />
            <h2 className="text-2xl font-normal capitalize text-slate-900">{theme.title}</h2>
          </div>
        </div>

        <span className="text-sm text-neutral-600 tabular-nums">
          {count + 1} / {target}
        </span>
      </div>

      {/* Progress dashes only */}
      <div className="flex items-center gap-1.5 px-0.5">
        {Array.from({ length: target }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i < count
                ? 'bg-neutral-900'
                : 'bg-slate-200'
            }`}
            style={{ flex: 1 }}
          />
        ))}
      </div>

      {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
      <div className="steps-editor">
        <form onSubmit={handleSubmit} className="steps-writing-panel">
          <div className="steps-writing-field steps-guided-field">
            {goal && <p id="writing-goal" className="sr-only">Goal to retype: {goal}</p>}
            <div ref={guideRef} className="steps-writing-guide" aria-hidden="true">
              {remainingGoal && <><span>{text}</span>{remainingGoal}</>}
            </div>
            <textarea
              aria-describedby={goal ? 'writing-goal' : undefined}
              onScroll={(event) => {
                if (guideRef.current) guideRef.current.scrollTop = event.currentTarget.scrollTop;
              }}
              aria-label="Your writing"
              maxLength={writingLimit}
              readOnly={saving}
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              enterKeyHint={isLast ? "done" : "send"}
              placeholder={goal ? undefined : "Type your manifestation here..."}
              required
            />
          </div>

          {goalTooLong && (
            <p id="goal-fill-limit" className="mx-4 mb-3 text-sm text-slate-600">
              Fill goal supports up to {writingLimit} characters per repetition.
            </p>
          )}
          <div className="steps-writing-footer">
            <span className="steps-writing-hint">Shift + Enter for a new line</span>
            {goal && (
              <button
                type="button"
                className="steps-writing-submit"
                disabled={saving || text === goal || goalTooLong}
                aria-describedby={goalTooLong ? 'goal-fill-limit' : undefined}
                onClick={() => setText(goal)}
              >
                Fill goal
              </button>
            )}
            <button
              type="submit"
              disabled={saving || !text.trim()}
              onPointerDown={(e) => {
                // Prevent tapping the submit button from blurring textarea / hiding keyboard
                e.preventDefault();
              }}
              onMouseDown={(e) => e.preventDefault()}
              className="steps-writing-submit"
            >
              {saving ? (
                <span>Saving...</span>
              ) : isLast ? (
                <>
                  <span>Complete Session</span>
                  <Check size={20} strokeWidth={3} />
                </>
              ) : (
                <>
                  <span>Submit #{count + 1}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
