import { BookOpen, CalendarDays, History, LogOut, Target } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function Brand() {
  return (
    <Link to="/" className="steps-brand" aria-label="Steps 369 home">
      <span className="steps-mark"><BookOpen size={21} strokeWidth={2.2} /></span>
      <span>Steps <strong>369</strong></span>
    </Link>
  );
}

const navigation = [
  { path: '/', label: 'Today', Icon: CalendarDays },
  { path: '/history', label: 'History', Icon: History },
  { path: '/goal', label: 'Goal', Icon: Target },
];

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <div className="steps-shell">
      <header className="steps-sidebar">
        <Brand />
        <nav className="steps-nav" aria-label="Main navigation">
          {navigation.map(({ path, label, Icon }) => (
            <NavLink key={path} to={path} end className="steps-nav-link">
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" className="steps-signout" aria-label="Sign out" onClick={() => supabase.auth.signOut()}>
          <LogOut size={20} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </header>
      <main className={pathname === '/' ? 'steps-main' : 'steps-main steps-detail'}>
        <Outlet />
      </main>
    </div>
  );
}
