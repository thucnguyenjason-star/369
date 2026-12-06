import { supabase } from './supabase';

export function readQuotes(userId) {
  return supabase.from('dashboard_quotes').select('quotes,revision').eq('user_id', userId).maybeSingle();
}

export function writeQuotes(userId, quotes, revision) {
  const table = supabase.from('dashboard_quotes');
  const query = revision === null
    ? table.insert({ user_id: userId, quotes })
    : table.update({ quotes, revision: revision + 1 }).eq('user_id', userId).eq('revision', revision);
  return query.select('quotes,revision').maybeSingle();
}
