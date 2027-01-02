import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { readGratitude } from '../lib/gratitude';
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
      supabase.from('gratitudes').select('content').eq('user_id', userId).eq('date', date).maybeSingle(),
    ]).then(([entries, gratitude]) => {
      if (!active) return;
      setResult({
        date,
        rows: entries.data ?? [],
        notes: [
          { label: 'Gratitude', content: readGratitude(gratitude.data?.content) },
        ].filter(({ content }) => content.length),
        error: entries.error || gratitude.error,
      });
    });
    return () => { active = false; };
  }, [date, userId]);

  const current = result?.date === date ? result : null;
  return (
    <div className="steps-editor">
      <div className="steps-day-heading steps-history-heading">
        <div>
          <Link to="/" className="steps-goal-link">Back</Link>
          <h1>Writing history</h1>
        </div>
        <label className="block font-normal">
          Date
          <input type="date" value={date} max={localDate()} onChange={(event) => {
            if (event.target.value !== date) {
              setResult(null);
              setDate(event.target.value);
            }
          }} className="ml-3 rounded-xl border border-slate-300 bg-white p-2" />
        </label>
      </div>
      {date && !current && <p role="status">Loading history…</p>}
      {current?.error && <p role="alert">Could not load some of the history for this date.</p>}
      {current && !current.error && !current.rows.length && !current.notes.length && (
        <p>No writing or journal entries for this date.</p>
      )}
      {current?.rows.length > 0 && periods.map(([id, name, target]) => {
        const row = current.rows.find((entry) => entry.period === id);
        if (!row) return null;
        const writings = Object.entries(row?.writings ?? {}).sort(([a], [b]) => Number(a) - Number(b));
        return (
          <section key={id} className="steps-history-section">
            <h2 className="font-normal">{name} · {row?.count ?? 0}/{target}</h2>
            {writings.length > 0 && (
              <ol className="ml-5 list-decimal space-y-2">
                {writings.map(([slot, writing]) => (
                  <li key={slot} value={Number(slot)} className="whitespace-pre-wrap wrap-anywhere">{writing.text?.normalize('NFC')}</li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
      {current?.notes.map(({ label, content }) => (
        <section key={label} className="steps-history-section">
          <h2 className="font-normal">{label}</h2>
          <ol className="ml-5 list-decimal space-y-2">
            {content.map((line, index) => <li key={index} className="whitespace-pre-wrap wrap-anywhere">{line.normalize('NFC')}</li>)}
          </ol>
        </section>
      ))}
    </div>
  );
}
