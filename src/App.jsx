import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import EntryForm from './pages/EntryForm';
import GoalSetting from './pages/GoalSetting';
import History from './pages/History';

import GratefulForm from './pages/GratefulForm';
import ActionForm from './pages/ActionForm';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        {!session ? (
          <Route path="*" element={<Auth />} />
        ) : (
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard session={session} />} />
            <Route path="history" element={<History session={session} />} />
            <Route path="goal" element={<GoalSetting session={session} />} />
            <Route path="entry/:period" element={<EntryForm session={session} />} />
            <Route path="grateful" element={<GratefulForm session={session} />} />
            <Route path="action" element={<ActionForm session={session} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
