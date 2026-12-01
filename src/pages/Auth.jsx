import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleAuth(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: fields.get('email').trim(),
        password: fields.get('password'),
      });
      if (error) throw error;
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="steps-auth">
      <div className="steps-auth-card">
        <span className="steps-mark"><BookOpen size={24} aria-hidden="true" /></span>
        <h1>Steps 369</h1>
        <p>Sign in to your daily practice.</p>
        <form onSubmit={handleAuth}>
          <label>Email<input type="email" name="email" autoComplete="username" required /></label>
          <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
          {error && <p role="alert" className="steps-auth-error">{error}</p>}
          <button disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </main>
  );
}
