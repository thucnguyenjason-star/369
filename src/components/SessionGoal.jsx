import { useEffect, useState } from 'react';
import { Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchLatestGoal, readGoal } from '../lib/goals';

export default function SessionGoal({ userId, confirmLeave }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    fetchLatestGoal(userId).then(({ data, error }) => {
      if (active) setResult({ userId, text: readGoal(data).text, error });
    });
    return () => { active = false; };
  }, [userId]);

  const goal = result?.userId === userId ? result : null;

  return (
    <aside className="steps-session-goal" aria-labelledby="session-goal">
      <div className="steps-session-goal-heading">
        <Target size={20} aria-hidden="true" />
        <h2 id="session-goal">Your goal</h2>
        <Link to="/goal" onClick={(event) => {
          if (!confirmLeave()) event.preventDefault();
        }}>{goal?.text || goal?.error ? 'Open goal' : 'Set goal'}</Link>
      </div>
      {!goal && <p role="status">Loading goal…</p>}
      {goal?.error && <p role="status">Could not load your goal.</p>}
      {goal && !goal.error && <p>{goal.text || 'Add a goal to refer to while writing.'}</p>}
    </aside>
  );
}
