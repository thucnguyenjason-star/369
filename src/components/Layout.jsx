import { Outlet, Link, useLocation } from 'react-router-dom';
import { Home, Target, LogOut } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';

export default function Layout() {
  const location = useLocation();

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
    <div className="h-[100dvh] bg-white flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden text-slate-800">
      {/* Header */}
      <header className="bg-white px-6 py-5 flex justify-between items-center shrink-0">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            {getGreeting()}
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
          </h1>
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
            {format(new Date(), 'EEEE, MMMM d')}
          </p>
        </div>
        <button 
          onClick={handleLogout} 
          className="w-10 h-10 flex items-center justify-center rounded-full border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <LogOut size={18} strokeWidth={2.5} />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-6 pb-6 bg-slate-50/30">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="bg-white border-t border-slate-100 flex justify-around py-4 shrink-0 px-6">
        <Link
          to="/"
          className={`flex flex-col items-center space-y-1.5 w-16 ${
            location.pathname === '/' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Home size={24} strokeWidth={location.pathname === '/' ? 2.5 : 2} />
          <span className="text-[11px] font-semibold">Home</span>
        </Link>
        <Link
          to="/goal"
          className={`flex flex-col items-center space-y-1.5 w-16 ${
            location.pathname === '/goal' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Target size={24} strokeWidth={location.pathname === '/goal' ? 2.5 : 2} />
          <span className="text-[11px] font-semibold">Goal</span>
        </Link>
      </nav>
    </div>
  );
}
