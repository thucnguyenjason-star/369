import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getTimeState = () => {
    const hour = time.getHours();
    if (hour < 12) {
      return { 
        bgOuter: '#fffbeb',
        bgInner: 'bg-gradient-to-b from-amber-50/90 via-amber-50/70 to-amber-50',
      };
    }
    if (hour < 18) {
      return { 
        bgOuter: '#fff7ed',
        bgInner: 'bg-gradient-to-b from-orange-50/90 via-orange-50/70 to-orange-50',
      };
    }
    return { 
      bgOuter: '#eef2ff',
      bgInner: 'bg-gradient-to-b from-indigo-50/90 via-indigo-50/70 to-indigo-50',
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

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className={`h-full w-full relative flex flex-col sm:max-w-md sm:mx-auto sm:shadow-2xl sm:rounded-[36px] overflow-hidden text-slate-800 ${timeState.bgInner}`}
    >
      <div 
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
          paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 1.5rem)',
          paddingRight: 'calc(env(safe-area-inset-right, 0px) + 1.5rem)',
        }}
        className="flex-1 flex flex-col justify-center"
      >
        
        <div className="flex flex-col items-center justify-center mb-10">
          <div className="w-24 h-24 shrink-0 rounded-3xl overflow-hidden shadow-sm flex items-center justify-center mb-5 bg-white p-1">
            <img src="/favicon.jpg" alt="Steps Logo" className="w-full h-full object-cover rounded-2xl" />
          </div>
          <h2 
            className="text-5xl font-black tracking-tight bg-cover bg-center text-transparent bg-clip-text"
            style={{ backgroundImage: "url('https://png.pngtree.com/thumb_back/fh260/background/20231105/pngtree-starry-night-a-black-textured-image-with-micro-relief-and-glitter-image_13741465.png')" }}
          >
            Steps
          </h2>
          <p className="text-slate-500 mt-2 font-medium text-[15px] text-center px-4">
            "When you want something, all the universe conspires in helping you to achieve it"
          </p>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm mb-6 font-medium border border-red-100">
            {error}
          </div>
        )}

        <form 
          onSubmit={handleAuth} 
          className="rounded-[32px] shadow-2xl bg-cover bg-center p-8 mt-4 border border-white/10"
          style={{ backgroundImage: "url('https://png.pngtree.com/thumb_back/fh260/background/20231105/pngtree-starry-night-a-black-textured-image-with-micro-relief-and-glitter-image_13741465.png')" }}
        >
          <div className="space-y-6">
            <div>
              <label className="block text-[11px] font-bold text-white/60 mb-2 uppercase tracking-widest">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-2 py-2 bg-transparent outline-none text-white text-[16px] font-medium placeholder:text-white/30 border-b border-white/20 focus:border-white transition-colors"
                style={{ WebkitTextFillColor: 'white', transition: 'background-color 5000s ease-in-out 0s' }}
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-white/60 mb-2 uppercase tracking-widest">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-2 py-2 bg-transparent outline-none text-white text-[16px] font-medium placeholder:text-white/30 border-b border-white/20 focus:border-white transition-colors"
                style={{ WebkitTextFillColor: 'white', transition: 'background-color 5000s ease-in-out 0s' }}
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-transparent text-white py-4 font-medium text-[16px] hover:text-white/80 transition-colors disabled:opacity-50 mt-4"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
