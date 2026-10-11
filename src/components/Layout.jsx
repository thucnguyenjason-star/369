import { Outlet, Link, useLocation } from 'react-router-dom';
import { Target, ListTodo, LogOut, Sun, Sunset, Moon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { useEffect, useState } from 'react';

export default function Layout() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getTimeState = () => {
    const hour = time.getHours();
    if (hour < 12) {
      return { 
        text: 'Good Morning', 
        icon: Sun, 
        iconColor: 'text-amber-500',
        bgOuter: '#fffbeb', // amber-50
        bgInner: 'bg-gradient-to-b from-amber-50/90 via-amber-50/70 to-amber-50',
        headerBg: 'bg-transparent'
      };
    }
    if (hour < 18) {
      return { 
        text: 'Good Afternoon', 
        icon: Sunset, 
        iconColor: 'text-orange-500',
        bgOuter: '#fff7ed', // orange-50
        bgInner: 'bg-gradient-to-b from-orange-50/90 via-orange-50/70 to-orange-50',
        headerBg: 'bg-transparent'
      };
    }
    return { 
      text: 'Good Evening', 
      icon: Moon, 
      iconColor: 'text-indigo-500',
      bgOuter: '#eef2ff', // indigo-50
      bgInner: 'bg-gradient-to-b from-indigo-50/90 via-indigo-50/70 to-indigo-50',
      headerBg: 'bg-transparent'
    };
  };

  const timeState = getTimeState();

  useEffect(() => {
    document.body.style.backgroundColor = timeState.bgOuter;
    document.documentElement.style.backgroundColor = timeState.bgOuter;
    const rootEl = document.getElementById('root');
    if (rootEl) rootEl.style.backgroundColor = timeState.bgOuter;
    const metaTheme = document.getElementById('theme-color-meta') || document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', timeState.bgOuter);
  }, [timeState.bgOuter]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const showHeader = location.pathname === '/';
  const Icon = timeState.icon;

  return (
    <div 
      className={`h-full w-full relative flex flex-col sm:max-w-md sm:mx-auto sm:shadow-2xl sm:rounded-[36px] overflow-hidden text-slate-800 ${timeState.bgInner}`}
    >
      {/* Header */}
      {showHeader && (
        <header 
          style={{ 
            paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.875rem)',
            paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 1.5rem)',
            paddingRight: 'calc(env(safe-area-inset-right, 0px) + 1.5rem)'
          }}
          className={`pb-4 flex justify-between items-center shrink-0 ${timeState.headerBg}`}
        >
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5 text-slate-900">
              <Icon size={26} strokeWidth={2.5} className={timeState.iconColor} />
              {timeState.text}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {format(time, 'EEEE, MMMM d')}
              </p>
              <span className="w-1 h-1 rounded-full bg-slate-300"></span>
              <p className="text-[11px] font-bold text-slate-500">
                {format(time, 'h:mm a')}
              </p>
            </div>
          </div>
          <button 
            onClick={handleLogout} 
            className="p-2 transition-colors text-slate-400 hover:text-slate-600 active:scale-95"
          >
            <LogOut size={20} strokeWidth={2.5} />
          </button>
        </header>
      )}

      {/* Main Content Area */}
      <main 
        style={{
          paddingTop: !showHeader ? 'calc(env(safe-area-inset-top, 0px) + 1rem)' : '0px',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)',
          paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 1.5rem)',
          paddingRight: 'calc(env(safe-area-inset-right, 0px) + 1.5rem)',
        }}
        className="flex-1 w-full overflow-y-auto relative bg-transparent flex flex-col scroll-container"
      >
        <Outlet />
      </main>
    </div>
  );
}
