import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ChevronLeft, Check, Sun, Sunset, Moon, Sparkles } from 'lucide-react';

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
      helper: 'Start your day with clarity and strong intention.',
    },
    afternoon: {
      title: 'Afternoon Session',
      icon: Sunset,
      iconColor: 'text-orange-500',
      badgeBg: 'bg-orange-50 text-orange-600',
      activeDot: 'bg-orange-500',
      btnClass: 'bg-orange-500 hover:bg-orange-600 shadow-orange-200',
      helper: 'Refocus your energy and reinforce your manifestation.',
    },
    evening: {
      title: 'Evening Session',
      icon: Moon,
      iconColor: 'text-indigo-500',
      badgeBg: 'bg-indigo-50 text-indigo-600',
      activeDot: 'bg-indigo-600',
      btnClass: 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200',
      helper: 'Anchor your belief before resting for the night.',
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
    if (!text.trim() || saving) return;

    setSaving(true);
    const nextCount = count + 1;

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

      setCount(nextCount);
      setText('');

      if (nextCount >= target) {
        setShowSuccess(true);
        setTimeout(() => navigate('/'), 1500);
      } else {
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus();
          }
        }, 50);
      }
    } catch (error) {
      console.error('Error submitting entry:', error.message);
      alert('Failed to save your entry. Please try again.');
    } finally {
      setSaving(false);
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
    <div className="space-y-6 pt-2 pb-6 flex-1 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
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

      {/* Progress Dots Indicator */}
      <div className="bg-white/70 backdrop-blur-xs p-4 rounded-2xl border border-slate-100 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <Sparkles size={14} className={theme.iconColor} />
            Write by hand #{count + 1}
          </span>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {count} of {target} completed
          </span>
        </div>

        <div className="flex items-center gap-2">
          {Array.from({ length: target }).map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i < count
                  ? `${theme.activeDot} scale-100`
                  : i === count
                  ? `${theme.activeDot} opacity-40 animate-pulse`
                  : 'bg-slate-200'
              }`}
              style={{ flex: 1 }}
            />
          ))}
        </div>
      </div>

      {/* Main Single Input Area */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col space-y-4">
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-sm focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition-all flex-1 flex flex-col">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Type your goal/affirmation completely by hand here..."
            className="w-full flex-1 bg-transparent text-slate-800 text-[16px] placeholder:text-slate-300 outline-none resize-none leading-relaxed min-h-[160px]"
            autoFocus
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={saving || !text.trim()}
          className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 text-white transition-all shadow-lg active:scale-[0.98] disabled:opacity-40 disabled:shadow-none disabled:active:scale-100 ${theme.btnClass}`}
        >
          {saving ? (
            <span>Saving...</span>
          ) : isLast ? (
            <>
              <span>Complete Session ({count + 1}/{target})</span>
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
