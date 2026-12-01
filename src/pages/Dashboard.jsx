import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Moon, PencilLine, Sun, Sunset, Target, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { localDate } from '../lib/localDate';

const periods = [
  { id: 'morning', title: 'Morning', target: 3, Icon: Sun },
  { id: 'afternoon', title: 'Afternoon', target: 6, Icon: Sunset },
  { id: 'evening', title: 'Evening', target: 9, Icon: Moon },
];

function PracticeCard({ period, count }) {
  const { id, title, target, Icon } = period;
  return (
    <Link className={'steps-practice-card steps-' + id} to={'/entry/' + id}>
      <div className="steps-card-top">
        <span className="steps-period-icon"><Icon size={22} aria-hidden="true" /></span>
        <span className="steps-session-count">{count}/{target}</span>
      </div>
      <div>
        <h3>{title}</h3>
        <p>{target} repetitions</p>
      </div>
      <div className="steps-segments" aria-hidden="true">
        {Array.from({ length: target }, (_, index) => (
          <span key={index} className={index < count ? 'is-filled' : undefined} />
        ))}
      </div>
      <span className="steps-card-action">
        {count >= target ? <Check size={16} aria-hidden="true" /> : <PencilLine size={16} aria-hidden="true" />}
        {count >= target ? 'Completed' : count ? 'Continue writing' : 'Start writing'}
      </span>
    </Link>
  );
}

export default function Dashboard({ session }) {
  const userId = session.user.id;
  const [today, setToday] = useState(localDate);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const current = result?.date === today ? result : null;

  useEffect(() => {
    const refreshDate = () => setToday(localDate());
    const timer = window.setInterval(refreshDate, 30000);
    document.addEventListener('visibilitychange', refreshDate);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshDate);
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('entries').select('period,count').eq('user_id', userId).eq('date', today),
      supabase.from('actions').select('id').eq('user_id', userId).eq('date', today).maybeSingle(),
      supabase.from('gratitudes').select('id').eq('user_id', userId).eq('date', today).maybeSingle(),
    ]).then(([entries, action, gratitude]) => {
      if (!active) return;
      setResult({
        date: today,
        counts: Object.fromEntries((entries.data ?? []).map(({ period, count }) => [period, count])),
        actionDone: Boolean(action.data),
        gratitudeDone: Boolean(gratitude.data),
        error: entries.error || action.error || gratitude.error,
      });
    });
    return () => { active = false; };
  }, [userId, today, attempt]);

  const total = periods.reduce((sum, { id, target }) => sum + Math.min(current?.counts[id] ?? 0, target), 0);
  const dateLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(new Date(today + 'T12:00:00'));

  return (
    <div className="steps-dashboard">
      <div className="steps-day-heading">
        <div><p>{dateLabel}</p><h1>Today</h1></div>
        <Link className="steps-goal-link" to="/goal"><Target size={18} aria-hidden="true" /> My goal</Link>
      </div>

      <section className="steps-hero" aria-labelledby="daily-practice-title">
        <div>
          <h2 id="daily-practice-title">Your 369 practice</h2>
          <p>Write 3, 6 and 9 times. Start any session whenever you’re ready.</p>
        </div>
        <div className="steps-total">
          <strong>{current && !current.error ? total : '—'} <span>/ 18</span></strong>
          <span>Repetitions today</span>
          <progress max={18} value={current && !current.error ? total : undefined} aria-label="Daily writing progress" />
        </div>
      </section>

      {!current && <p className="steps-notice" role="status">Loading today’s progress…</p>}
      {current?.error && (
        <p className="steps-notice" role="alert">Could not load some of today’s progress.{' '}
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
        </p>
      )}

      <section className="steps-section" aria-labelledby="sessions-title">
        <h2 id="sessions-title">Writing sessions</h2>
        <div className="steps-practice-grid">
          {periods.map((period) => (
            <PracticeCard key={period.id} period={period} count={current?.counts[period.id] ?? 0} />
          ))}
        </div>
      </section>

      <section className="steps-section" aria-labelledby="journal-title">
        <h2 id="journal-title">Daily journal</h2>
        <div className="steps-journal-grid">
          <Link to="/action" className="steps-journal-card">
            <span className="steps-journal-icon steps-action-icon"><Zap size={21} aria-hidden="true" /></span>
            <div><h3>Action</h3><p>A step toward your goal</p></div>
            <span className="steps-journal-status">{current?.actionDone ? 'Saved' : 'Write'}</span>
          </Link>
          <Link to="/grateful" className="steps-journal-card">
            <span className="steps-journal-icon steps-gratitude-icon"><Heart size={21} aria-hidden="true" /></span>
            <div><h3>Gratitude</h3><p>Something you appreciate</p></div>
            <span className="steps-journal-status">{current?.gratitudeDone ? 'Saved' : 'Write'}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
