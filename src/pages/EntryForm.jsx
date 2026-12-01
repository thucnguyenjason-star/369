import { useState, useEffect, useRef } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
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
  const pendingWrite = useRef(null);
  const busy = useRef(false);
  const [day, setDay] = useState(localDate);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);

  const [text, setText] = useState('');
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const targets = { morning: 3, afternoon: 6, evening: 9 };
  const target = targets[period] || 3;

  const themes = {
    morning: {
      title: 'Morning Session',
      icon: Sun,
      iconColor: 'text-amber-500',
      badgeBg: 'bg-amber-50 text-amber-600',
      activeDot: 'bg-amber-500',
      btnClass: 'bg-amber-500 hover:bg-amber-600 shadow-amber-200',
    },
    afternoon: {
      title: 'Afternoon Session',
      icon: Sunset,
      iconColor: 'text-orange-500',
      badgeBg: 'bg-orange-50 text-orange-600',
      activeDot: 'bg-orange-500',
      btnClass: 'bg-orange-500 hover:bg-orange-600 shadow-orange-200',
    },
    evening: {
      title: 'Evening Session',
      icon: Moon,
      iconColor: 'text-indigo-500',
      badgeBg: 'bg-indigo-50 text-indigo-600',
      activeDot: 'bg-indigo-600',
      btnClass: 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200',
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
    return <div className="p-8 text-center text-slate-400 font-medium">Loading session...</div>;
  }

  if (count >= target) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center space-y-4 py-12 animate-in fade-in">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
          <Check size={40} strokeWidth={3} />
        </div>
        <h3 className="text-2xl font-bold text-slate-800">Session Completed!</h3>
        <p className="text-slate-500 font-medium text-center px-6">
          You've written your manifestation {target} of {target} times for this session today.
        </p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-6 py-3.5 rounded-2xl bg-slate-900 text-white font-bold text-sm shadow-md active:scale-95 transition-all"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const isLast = count + 1 === target;

  return (
    <div className="space-y-5 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            aria-label="Back to dashboard"
            disabled={saving}
            onClick={() => {
              if (text.trim()) {
                if (!window.confirm('You have unsaved text. Are you sure you want to leave?')) return;
              }
              navigate('/');
            }}
            className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors shrink-0 active:scale-95"
          >
            <ChevronLeft size={24} strokeWidth={2.5} />
          </button>
          <div className="flex items-center gap-2">
            <PeriodIcon size={26} className={theme.iconColor} strokeWidth={2.5} />
            <h2 className="text-2xl font-extrabold capitalize text-slate-900">{theme.title}</h2>
          </div>
        </div>

        <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${theme.badgeBg}`}>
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
                ? theme.activeDot
                : 'bg-slate-200'
            }`}
            style={{ flex: 1 }}
          />
        ))}
      </div>

      {/* Main Single Input Area identical structure to Action & Gratitude */}
      {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="steps-writing-field bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
          <textarea
            aria-label="Your writing"
            maxLength={2000}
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
            placeholder="Type your manifestation here..."
            className="w-full bg-transparent text-slate-800 text-[16px] placeholder:text-slate-300 outline-none min-h-[150px] resize-none leading-relaxed overflow-y-auto"
            required
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={saving || !text.trim()}
          onPointerDown={(e) => {
            // Prevent tapping the submit button from blurring textarea / hiding keyboard
            e.preventDefault();
          }}
          onMouseDown={(e) => e.preventDefault()}
          className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 text-white transition-all shadow-lg active:scale-[0.98] disabled:opacity-40 disabled:shadow-none disabled:active:scale-100 ${theme.btnClass}`}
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
      </form>
    </div>
  );
}
