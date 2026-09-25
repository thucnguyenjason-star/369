import { Outlet, Link, useLocation } from 'react-router-dom';
import { Target, ListTodo, LogOut } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { useEffect } from 'react';

export default function Layout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    document.body.style.backgroundColor = '#f8fafc'; // slate-50
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div className="h-full w-full relative flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden text-slate-800 bg-white">
      {/* Header */}
      <header 
        style={{ paddingTop: `calc(env(safe-area-inset-top) + 1.25rem)` }}
        className="px-6 pb-5 flex justify-between items-center shrink-0 bg-white"
      >
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2 text-slate-900">
            {isHome ? 'Who are you becoming?' : getGreeting()}
            {!isHome && <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>}
          </h1>
          {!isHome && (
            <p className="text-[11px] font-semibold uppercase tracking-wider mt-0.5 text-slate-400">
              {format(new Date(), 'EEEE, MMMM d')}
            </p>
          )}
        </div>
        <button 
          onClick={handleLogout} 
          className="w-10 h-10 flex items-center justify-center rounded-full transition-colors border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50"
        >
          <LogOut size={18} strokeWidth={2.5} />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full h-full overflow-y-auto relative bg-slate-50/30 px-6 pb-6">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav 
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.5rem)' }}
        className="flex justify-around px-6 shrink-0 bg-white border-t border-slate-100 pt-4"
      >
        <Link
          to="/"
          className={`flex flex-col items-center space-y-1.5 w-16 transition-colors ${
            isHome ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Target size={24} strokeWidth={isHome ? 2.5 : 2} />
          <span className="text-[11px] font-semibold">Goals</span>
        </Link>
        <Link
          to="/steps"
          className={`flex flex-col items-center space-y-1.5 w-20 transition-colors ${
            location.pathname === '/steps' 
              ? 'text-blue-600' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <ListTodo size={24} strokeWidth={location.pathname === '/steps' ? 2.5 : 2} />
          <span className="text-[11px] font-semibold">Action Steps</span>
        </Link>
      </nav>
    </div>
  );
}
