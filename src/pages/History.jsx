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
  const [date, setDate] = useState(localDate);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!date) return;
    let active = true;
    supabase.from('entries').select('period,count,writings')
      .eq('user_id', session.user.id).eq('date', date)
      .then(({ data, error }) => {
        if (active) setResult({ date, rows: data ?? [], error });
      });
    return () => { active = false; };
  }, [date, session.user.id]);

  const current = result?.date === date ? result : null;
  return (
    <div className="space-y-4 pb-4">
      <Link to="/" className="inline-flex min-h-11 items-center text-sm font-bold underline">Dashboard</Link>
      <h1 className="text-2xl font-extrabold">Writing history</h1>
      <label className="block font-medium">
        Date
        <input type="date" value={date} max={localDate()} onChange={(event) => {
          setResult(null);
          setDate(event.target.value);
        }} className="ml-3 rounded-xl border border-slate-300 bg-white p-2" />
      </label>
      {date && !current && <p role="status">Loading history…</p>}
      {current?.error && <p role="alert">Could not load writing history.</p>}
      {current && !current.error && !current.rows.length && <p>No sessions recorded for this date.</p>}
      {current && !current.error && current.rows.length > 0 && periods.map(([id, name, target]) => {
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
    </div>
  );
}
