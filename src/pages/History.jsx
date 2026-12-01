import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { localDate } from '../lib/localDate';

const periods = [
  ['morning', 'Morning', 3],
  ['afternoon', 'Afternoon', 6],
  ['evening', 'Evening', 9],
];

export default function History({ session }) {
  const userId = session.user.id;
  const [date, setDate] = useState(localDate);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!date) return;
    let active = true;
    Promise.all([
      supabase.from('entries').select('period,count,writings').eq('user_id', userId).eq('date', date),
      supabase.from('actions').select('content').eq('user_id', userId).eq('date', date).maybeSingle(),
      supabase.from('gratitudes').select('content').eq('user_id', userId).eq('date', date).maybeSingle(),
    ]).then(([entries, action, gratitude]) => {
      if (!active) return;
      setResult({
        date,
        rows: entries.data ?? [],
        notes: [
          { label: 'Action', content: action.data?.content },
          { label: 'Gratitude', content: gratitude.data?.content },
        ].filter(({ content }) => content?.trim()),
        error: entries.error || action.error || gratitude.error,
      });
    });
    return () => { active = false; };
  }, [date, userId]);

  const current = result?.date === date ? result : null;
  return (
    <div className="space-y-4 pb-4">
      <Link to="/" className="inline-flex min-h-11 items-center text-sm font-bold underline">Dashboard</Link>
      <h1 className="text-2xl font-extrabold">Writing history</h1>
      <label className="block font-medium">
        Date
        <input type="date" value={date} max={localDate()} onChange={(event) => {
          if (event.target.value !== date) {
            setResult(null);
            setDate(event.target.value);
          }
        }} className="ml-3 rounded-xl border border-slate-300 bg-white p-2" />
      </label>
      {date && !current && <p role="status">Loading history…</p>}
      {current?.error && <p role="alert">Could not load some of the history for this date.</p>}
      {current && !current.error && !current.rows.length && !current.notes.length && (
        <p>No writing or journal entries for this date.</p>
      )}
      {current?.rows.length > 0 && periods.map(([id, name, target]) => {
        const row = current.rows.find((entry) => entry.period === id);
        const writings = Object.entries(row?.writings ?? {}).sort(([a], [b]) => Number(a) - Number(b));
        return (
          <section key={id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold">{name} · {row?.count ?? 0}/{target}</h2>
            {writings.length > 0 && (
              <ol className="ml-5 mt-2 list-decimal space-y-2">
                {writings.map(([slot, writing]) => (
                  <li key={slot} value={Number(slot)} className="whitespace-pre-wrap wrap-anywhere">{writing.text}</li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
      {current?.notes.map(({ label, content }) => (
        <section key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-bold">{label}</h2>
          <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{content}</p>
        </section>
      ))}
    </div>
  );
}
