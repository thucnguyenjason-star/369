import { useEffect, useRef, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { LunarDate } from 'vietnamese-lunar-calendar';
import { X } from 'lucide-react';
import CelestialGlyph from '../components/CelestialGlyph';
import { CosmicPortal } from '../components/CosmicPortal';
import LivingOrbit from '../components/LivingOrbit';
import { supabase } from '../lib/supabase';
import { gratitudeTarget, readGratitude } from '../lib/gratitude';
import { dashboardObservances } from '../lib/dashboardObservances';
import { localDate } from '../lib/localDate';
import './DashboardTrackers.css';
import Landscape from './Landscape';
import DashboardQuotes from '../components/DashboardQuotes';

const tasks = [
  { id: 'morning', title: 'Morning', endsAt: 12, target: 3, whisper: 'The art of beginning.' },
  { id: 'afternoon', title: 'Afternoon', endsAt: 18, target: 6, whisper: 'Trust the unfolding.' },
  { id: 'evening', title: 'Evening', target: 9, whisper: 'The beauty of surrender.' },
  { id: 'gratitude', title: 'Gratitude', target: gratitudeTarget, path: '/grateful' },
];

function clockSession(hour) {
  return tasks.find(task => hour < (task.endsAt ?? 24));
}

function TaskControl({ task, count, hour, selected, onSelect }) {
  const { title, target, path, endsAt } = task;
  const completed = count != null && count >= target;
  const late = count != null && !completed && endsAt != null && hour >= endsAt;
  const status = completed ? 'Completed' : late ? 'Past session time, still open' : '';
  const label = status ? title + ' · ' + status : title;
  const symbol = (
    <span className="steps-task-symbol" aria-hidden="true">
      {task.id === 'gratitude' ? <CelestialGlyph name="gratitude" size={26} /> : <>{target}<small>{title}</small></>}
      {completed && <CelestialGlyph name="complete" className="task-done" size={18} />}
      {late && <X className="task-late" size={14} strokeWidth={2.5} />}
    </span>
  );
  return path ? (
    <Link className="steps-gratitude" to={path} aria-label={label} title={label}>{symbol}</Link>
  ) : (
    <button type="button" className="steps-task-link" data-body={task.id} aria-pressed={selected}
      aria-label={label} title={label} onClick={() => onSelect(task)}>
      <span className="living-sphere" aria-hidden="true" />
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
  const landscape = useRef(null);
  const periodKey = today + clockTask.id;
  const selectedTask = selection?.key === periodKey ? selection.task : clockTask;
  const selectTask = task => setSelection({ key: periodKey, task });
  const taskControl = (task) => (
    <TaskControl key={task.id} task={task} selected={task === selectedTask}
      onSelect={selectTask}
      count={current && !current.error ? (counts[task.id] ?? 0) : null} hour={hour} />
  );
  const vegetarianDay = lunar.date === 1 || lunar.date === 15;
  const observances = dashboardObservances(month, day, lunar);

  return (
    <div className="steps-dashboard" data-time={selectedTask.id} data-awakening={awakening}>
      <Landscape ref={session ? landscape : null} period={selectedTask.id} awakening={awakening} />
      {!session ? children : (
        <>
          <header className="steps-dashboard-heading">
            <div className="rhythm-top">
              <div className="rhythm-mark">369.<small>Steps</small></div>
              <div className="steps-dashboard-actions">
                <Link className="steps-goal-link" to="/goal" aria-label="My goal" title="My goal"><CelestialGlyph name="goal" size={23} /></Link>
                <button className="steps-goal-link" type="button" aria-label="Sign out" title="Sign out" onClick={() => supabase.auth.signOut()}>
                  <CelestialGlyph name="exit" size={23} />
                </button>
              </div>
            </div>

            <p className="rhythm-date"><time dateTime={today}>{dateLabel}</time></p>
            <h1>Good {selectedTask.title}.</h1>
            <p className="rhythm-events">Lunar date {lunar.date}/{lunar.month}{lunar.isLeap ? ' (leap month)' : ''}{vegetarianDay ? ' (Vegetarian day)' : ''} &middot; {observances || 'No event today'}</p>
            <p className="rhythm-whisper">
              {tasks.slice(0, 3).map(task => (
                <span key={task.id} aria-hidden={task !== selectedTask}>{task.whisper}</span>
              ))}
            </p>
            {current?.error && (
              <p className="steps-notice" role="alert">Could not load some of today’s progress.{' '}
                <button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
              </p>
            )}
          </header>

          <LivingOrbit selected={tasks.indexOf(selectedTask)} landscape={landscape}
            onSelect={index => selectTask(tasks[index])}>
            {tasks.slice(0, 3).map(taskControl)}
          </LivingOrbit>
          <CosmicPortal task={selectedTask} />
          {taskControl(tasks[3])}
          <DashboardQuotes key={userId} userId={userId} />
          <Outlet />
        </>
      )}
    </div>
  );
}
