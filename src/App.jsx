import { useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { installAppViewport } from './lib/appViewport';
import './appShell.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import Universe from './components/Universe';
import Layout from './components/Layout';
import Heartbeat from './components/Heartbeat';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import EntryForm from './pages/EntryForm';
import GoalSetting from './pages/GoalSetting';
import History from './pages/History';

import GratefulForm from './pages/GratefulForm';

function App() {
  useLayoutEffect(installAppViewport, []);
  const [session, setSession] = useState(null);
  const [sequence, setSequence] = useState('launch');
  const [loading, setLoading] = useState(true);

  const playDaily = useCallback(() => setSequence('daily'), []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const awakening = sequence === 'launch';
  return (
    <BrowserRouter>
      {sequence && <Universe sequence={sequence} onExited={() => setSequence(null)} />}
      <div className="app-shell" inert={!!sequence}>
        <Routes>
          {(session || loading || awakening) && (
            <Route path="/" element={<Layout />}>
              <Route element={
                <Heartbeat gratitude={session && <GratefulForm session={session} />}>
                  <Dashboard session={session} awakening={awakening}>
                    {!loading && !session && <Auth />}
                  </Dashboard>
                </Heartbeat>
              }>
                <Route index element={null} />
                {session && <Route path="grateful" element={null} />}
                {session && <Route path="goal" element={<GoalSetting session={session} />} />}
              </Route>
              {session && (
                <>
                  <Route path="history" element={<History session={session} />} />
                  <Route path="entry/:period" element={<EntryForm session={session} onDailyComplete={playDaily} />} />
                </>
              )}
            </Route>
          )}
          <Route path="*" element={loading ? null : session ? <Navigate to="/" replace /> : <Auth />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
