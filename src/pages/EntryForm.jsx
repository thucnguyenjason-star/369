import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ChevronLeft, Check, Sun, Sunset, Moon } from 'lucide-react';

export default function EntryForm({ session }) {
  const { period } = useParams();
  const navigate = useNavigate();
  const textareaRef = useRef(null);

  const [text, setText] = useState('');
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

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
  }, [period]);

  const fetchCurrentProgress = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('entries')
        .select('count')
        .eq('user_id', session.user.id)
        .eq('date', today)
        .eq('period', period)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      setCount(data?.count || 0);
    } catch (error) {
      console.error('Error fetching entry progress:', error.message);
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
    if (e) e.preventDefault();
    const contentToSave = text.trim();
    if (!contentToSave || saving) return;

    const nextCount = count + 1;

    // Instant optimistic update: update count and clear text immediately
    setCount(nextCount);
    setText('');

    // Ensure textarea remains focused synchronously so mobile keyboard stays open
    if (textareaRef.current) {
      textareaRef.current.focus();
    }

    if (nextCount >= target) {
      setSaving(true);
      try {
        const today = new Date().toISOString().split('T')[0];
        const { error } = await supabase.from('entries').upsert(
          {
            user_id: session.user.id,
            date: today,
            period: period,
            count: nextCount,
          },
          { onConflict: 'user_id,date,period' }
        );

        if (error) throw error;
        setShowSuccess(true);
        setTimeout(() => navigate('/'), 1500);
      } catch (err) {
        console.error('Error submitting final entry:', err.message);
        alert('Failed to save your entry. Please try again.');
        setSaving(false);
      }
    } else {
      // Save intermediate progress asynchronously in background
      const today = new Date().toISOString().split('T')[0];
      supabase
        .from('entries')
        .upsert(
          {
            user_id: session.user.id,
            date: today,
            period: period,
            count: nextCount,
          },
          { onConflict: 'user_id,date,period' }
        )
        .then(({ error }) => {
          if (error) console.error('Error saving entry progress:', error.message);
        });
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400 font-medium">Loading session...</div>;
  }

  if (showSuccess) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-50/90 backdrop-blur-sm animate-in fade-in duration-300">
        <div className="bg-white p-8 rounded-3xl shadow-xl flex flex-col items-center gap-4 transform animate-in zoom-in-50 duration-500 border border-emerald-100">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
            <Check size={40} strokeWidth={3} />
          </div>
          <h3 className="text-2xl font-bold text-slate-800">Done!</h3>
          <p className="text-slate-500 font-medium text-center">
            Completed all {target} times for {theme.title}
          </p>
        </div>
      </div>
    );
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
            onClick={() => {
              if (text.trim()) {
                if (!window.confirm('You have unsaved text. Are you sure you want to leave?')) return;
              }
              navigate(-1);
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
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            enterKeyHint={isLast ? "done" : "send"}
            placeholder="Type your manifestation here..."
            className="w-full bg-transparent text-slate-800 text-[16px] placeholder:text-slate-300 outline-none min-h-[150px] resize-none leading-relaxed overflow-hidden"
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
