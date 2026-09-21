import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Zap, ArrowRight } from 'lucide-react';

export default function GoalSetting({ session }) {
  const [goal, setGoal] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetchGoal();
  }, []);

  const fetchGoal = async () => {
    try {
      const { data, error } = await supabase
        .from('goals')
        .select('goal_text')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      if (data) {
        setGoal(data.goal_text);
      }
    } catch (error) {
      console.error('Error fetching goal:', error.message);
    } finally {
      setFetching(false);
    }
  };

  const saveGoal = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const { error } = await supabase.from('goals').insert([
        {
          user_id: session.user.id,
          goal_text: goal,
        },
      ]);

      if (error) throw error;
      setMessage('Goal saved successfully!');
    } catch (error) {
      console.error('Error saving goal:', error.message);
      setMessage('Failed to save goal.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="p-4 text-center text-slate-500">Loading...</div>;

  return (
    <div className="space-y-6 pt-2">
      <div>
        <div className="inline-block bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-3 border border-blue-100">
          3-6-9 Method
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Set Your Goal</h2>
        <p className="text-slate-500 mt-2 text-sm leading-relaxed">
          Write it in the present tense, as if it has already happened and feels true right now.
        </p>
      </div>

      {message && (
        <div className="bg-green-50 text-green-700 p-4 rounded-2xl text-sm font-medium">
          {message}
        </div>
      )}

      <form onSubmit={saveGoal} className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g., I am so happy and grateful now that I earn $10,000 a month."
            className="w-full bg-transparent text-slate-800 text-[15px] placeholder:text-slate-300 outline-none min-h-[160px] resize-none leading-relaxed"
            required
          />
          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center">
            <div className="flex items-center gap-1.5 text-blue-600">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              <span className="text-xs font-semibold">Present-state phrasing</span>
            </div>
            <span className="text-xs font-medium text-slate-400">
              {goal.length} characters
            </span>
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 flex gap-3 border border-slate-100">
          <div className="text-blue-500 shrink-0 mt-0.5">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <p className="text-sm text-slate-500 leading-relaxed font-medium">
            Embody the emotion. Read this 3 times this morning, 6 in afternoon, and 9 at night.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading || !goal.trim()}
          className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Set New Goal'}
          {!loading && <ArrowRight size={18} strokeWidth={2.5} />}
        </button>
      </form>
    </div>
  );
}
