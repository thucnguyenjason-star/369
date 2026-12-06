import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LunarDate } from 'vietnamese-lunar-calendar';
import { Check, Heart, LogOut, Moon, Sun, Sunset, Target, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { gratitudeTarget, readGratitude } from '../lib/gratitude';
import { dashboardObservances } from '../lib/dashboardObservances';
import { localDate } from '../lib/localDate';
import './DashboardTrackers.css';
import DashboardQuotes from '../components/DashboardQuotes';

const tasks = [
  { id: 'morning', title: 'Morning', endsAt: 12, Icon: Sun, target: 3 },
  { id: 'afternoon', title: 'Afternoon', endsAt: 18, Icon: Sunset, target: 6 },
  { id: 'evening', title: 'Evening', Icon: Moon, target: 9 },
  { id: 'gratitude', title: 'Gratitude', Icon: Heart, target: gratitudeTarget, path: '/grateful' },
];

function TaskLink({ task, count, hour }) {
  const { id, title, target, path, Icon, endsAt } = task;
  const completed = count != null && count >= target;
  const late = count != null && !completed && endsAt != null && hour >= endsAt;
  const status = completed ? 'Completed' : late ? 'Past session time, still open' : '';
  const StatusIcon = completed ? Check : late ? X : null;
  const label = status ? title + ' · ' + status : title;
  return (
    <Link className="steps-task-link" to={path ?? '/entry/' + id} aria-label={label} title={label}>
      <span className="steps-task-symbol" aria-hidden="true">
        <Icon size={27} />
        {StatusIcon && <StatusIcon className="steps-task-status" size={14} strokeWidth={2.5} />}
      </span>
    </Link>
  );
}

export default function Dashboard({ session }) {
  const userId = session.user.id;
  const [now, setNow] = useState(() => new Date());
  const today = localDate(now);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const current = result?.date === today ? result : null;

  useEffect(() => {
    const refreshDate = () => setNow(new Date());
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
      supabase.from('gratitudes').select('content').eq('user_id', userId).eq('date', today).maybeSingle(),
    ]).then(([entries, gratitude]) => {
      if (!active) return;
      setResult({
        date: today,
        counts: Object.fromEntries((entries.data ?? []).map(({ period, count }) => [period, count])),
        gratitudeCount: readGratitude(gratitude.data?.content).length,
        error: entries.error || gratitude.error,
      });
    });
    return () => { active = false; };
  }, [userId, today, attempt]);

  const counts = { ...current?.counts, gratitude: current?.gratitudeCount ?? 0 };
  const dateLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(new Date(today + 'T12:00:00'));
  const [year, month, day] = today.split('-').map(Number);
  const lunar = new LunarDate(year, month, day);
  const hour = now.getHours();
  const greetingTask = tasks[hour < 12 ? 0 : hour < 18 ? 1 : 2];
  const GreetingIcon = greetingTask.Icon;
  const vegetarianDay = lunar.date === 1 || lunar.date === 15;
  const observances = dashboardObservances(month, day, lunar);

  return (
    <div className="steps-dashboard">
      <header className="steps-dashboard-heading">
        <div className="steps-day-heading">
          <div>
            <h1 className="steps-greeting"><GreetingIcon aria-hidden="true" /> <span>Good {greetingTask.title}</span></h1>
            <p className="steps-solar-date"><time dateTime={today}>{dateLabel}</time></p>
            <p>Lunar date {lunar.date}/{lunar.month}{lunar.isLeap ? ' (leap month)' : ''}{vegetarianDay ? ' (Vegetarian day)' : ''}</p>
            <p>{observances || 'No event today'}</p>
          </div>
          <div className="steps-dashboard-actions">
            <Link className="steps-goal-link" to="/goal" aria-label="My goal" title="My goal"><Target size={20} aria-hidden="true" /></Link>
            <button className="steps-goal-link" type="button" aria-label="Sign out" title="Sign out" onClick={() => supabase.auth.signOut()}>
              <LogOut size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        {current?.error && (
          <p className="steps-notice" role="alert">Could not load some of today’s progress.{' '}
            <button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
          </p>
        )}
      </header>

      <section className="steps-section" aria-label="Daily tasks">
        <div className="steps-task-list">
          {tasks.map((task) => (
            <TaskLink key={task.id} task={task} count={current && !current.error ? (counts[task.id] ?? 0) : null} hour={hour} />
          ))}
        </div>
      </section>
      <DashboardQuotes key={userId} userId={userId} />
    </div>
  );
}
