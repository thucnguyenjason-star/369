import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { LunarDate } from 'vietnamese-lunar-calendar';
import { Check, Heart, LogOut, Plus, Target, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { gratitudeTarget, readGratitude } from '../lib/gratitude';
import { dashboardObservances } from '../lib/dashboardObservances';
import { localDate } from '../lib/localDate';
import './DashboardTrackers.css';
import Landscape from './Landscape';
import DashboardQuotes from '../components/DashboardQuotes';

const tasks = [
  { id: 'morning', title: 'Morning', endsAt: 12, target: 3 },
  { id: 'afternoon', title: 'Afternoon', endsAt: 18, target: 6 },
  { id: 'evening', title: 'Evening', target: 9 },
  { id: 'gratitude', title: 'Gratitude', Icon: Heart, target: gratitudeTarget, path: '/grateful' },
];

function clockSession(hour) {
  return tasks.find(task => hour < (task.endsAt ?? 24));
}

function TaskControl({ task, count, hour, selected, onSelect }) {
  const { title, target, path, Icon, endsAt } = task;
  const completed = count != null && count >= target;
  const late = count != null && !completed && endsAt != null && hour >= endsAt;
  const status = completed ? 'Completed' : late ? 'Past session time, still open' : '';
  const StatusIcon = completed ? Check : late ? X : null;
  const label = status ? title + ' · ' + status : title;
  const symbol = (
    <span className="steps-task-symbol" aria-hidden="true">
      {Icon ? <Icon size={26} strokeWidth={1.5} /> : <>{target}<small>{title}</small></>}
      {StatusIcon && <StatusIcon className={completed ? 'task-done' : 'task-late'} size={14} strokeWidth={2.5} />}
    </span>
  );
  return path ? (
    <Link className="steps-gratitude" to={path} aria-label={label} title={label}>{symbol}</Link>
  ) : (
    <button type="button" className="steps-task-link" aria-pressed={selected}
      aria-label={label} title={label} onClick={() => onSelect(task)}>
      {symbol}
    </button>
  );
}

export default function Dashboard({ session, awakening = false, children }) {
  const userId = session?.user.id;
  const [now, setNow] = useState(() => new Date());
  const today = localDate(now);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const current = result?.date === today ? result : null;

  useEffect(() => {
    let timer;
    function refreshDate() {
      window.clearTimeout(timer);
      if (document.hidden) return;

      const currentTime = new Date();
      setNow(currentTime);
      const boundary = new Date(currentTime);
      boundary.setHours(clockSession(currentTime.getHours()).endsAt ?? 24, 0, 0, 0);
      // Keep the clock-change fallback, but never sleep past a local boundary.
      timer = window.setTimeout(refreshDate, Math.min(30000, boundary - currentTime));
    }
    refreshDate();
    document.addEventListener('visibilitychange', refreshDate);
    window.addEventListener('pageshow', refreshDate);
    window.addEventListener('focus', refreshDate);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refreshDate);
      window.removeEventListener('pageshow', refreshDate);
      window.removeEventListener('focus', refreshDate);
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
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
  const clockTask = clockSession(hour);
  const [selection, setSelection] = useState(null);
  const periodKey = today + clockTask.id;
  const selectedTask = selection?.key === periodKey ? selection.task : clockTask;
  const taskControl = (task) => (
    <TaskControl key={task.id} task={task} selected={task === selectedTask}
      onSelect={(task) => setSelection({ key: periodKey, task })}
      count={current && !current.error ? (counts[task.id] ?? 0) : null} hour={hour} />
  );
  const vegetarianDay = lunar.date === 1 || lunar.date === 15;
  const observances = dashboardObservances(month, day, lunar);

  return (
    <div className="steps-dashboard" data-time={selectedTask.id} data-awakening={awakening}>
      <Landscape period={selectedTask.id} awakening={awakening} />
      {!session ? children : (
        <>
          <header className="steps-dashboard-heading">
            <div className="rhythm-top">
              <div className="rhythm-mark">369.<small>Steps</small></div>
              <div className="steps-dashboard-actions">
                <Link className="steps-goal-link" to="/goal" aria-label="My goal" title="My goal"><Target size={20} aria-hidden="true" /></Link>
                <button className="steps-goal-link" type="button" aria-label="Sign out" title="Sign out" onClick={() => supabase.auth.signOut()}>
                  <LogOut size={20} aria-hidden="true" />
                </button>
              </div>
            </div>

            <p className="rhythm-date"><time dateTime={today}>{dateLabel}</time></p>
            <h1>Good {selectedTask.title}.</h1>
            <p className="rhythm-events">Lunar date {lunar.date}/{lunar.month}{lunar.isLeap ? ' (leap month)' : ''}{vegetarianDay ? ' (Vegetarian day)' : ''} &middot; {observances || 'No event today'}</p>
            {current?.error && (
              <p className="steps-notice" role="alert">Could not load some of today’s progress.{' '}
                <button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
              </p>
            )}
          </header>

          <footer className="rhythm-footer">
            <nav aria-label="Daily tasks">{tasks.slice(0, 3).map(taskControl)}</nav>
            <p>{{ morning: 'Begin with intention.', afternoon: 'Return to your intention.', evening: 'Reflect. Release. Rest.' }[selectedTask.id]}</p>
          </footer>
          <Link className="steps-affirmation-add" to={'/entry/' + selectedTask.id}
            aria-label={'Add ' + selectedTask.title + ' affirmation'} title={'Add ' + selectedTask.title + ' affirmation'}>
            <Plus size={28} strokeWidth={1.5} aria-hidden="true" />
          </Link>
          {taskControl(tasks[3])}
          <DashboardQuotes key={userId} userId={userId} />
          <Outlet />
        </>
      )}
    </div>
  );
}
