import { supabase } from './supabase';

// Each user has one revisioned JSONB array. Keep unattributed entries in
// their original string format and store an author alongside its own text.
function unpack({ data, error }) {
  if (!data) return { data, error };
  const quotes = data.quotes.map(entry => typeof entry === 'string'
    ? { text: entry, author: null }
    : { text: entry.text, author: entry.author?.trim() || null });
  return { data: { ...data, quotes }, error };
}

export function readQuotes(userId) {
  return supabase.from('dashboard_quotes').select('quotes,revision').eq('user_id', userId).maybeSingle().then(unpack);
}

export function writeQuotes(userId, reflections, revision) {
  const quotes = reflections.map(({ text, author }) => author ? { text, author } : text);
  const table = supabase.from('dashboard_quotes');
  const query = revision === null
    ? table.insert({ user_id: userId, quotes })
    : table.update({ quotes, revision: revision + 1 }).eq('user_id', userId).eq('revision', revision);
  return query.select('quotes,revision').maybeSingle().then(unpack);
}
