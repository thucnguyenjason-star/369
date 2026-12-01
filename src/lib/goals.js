import { supabase } from './supabase';

export function fetchLatestGoal(userId) {
  return supabase.from('goals').select('id,goal_text,bg_image_url')
    .eq('user_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle();
}

export function readGoal(goal) {
  let slides = [{ url: null, text: '' }];
  try {
    const parsed = JSON.parse(goal?.bg_image_url ?? 'null');
    if (Array.isArray(parsed)) slides = parsed;
  } catch {
    // Older goals can store a plain image URL.
  }
  const text = goal?.goal_text?.trim()
    ? goal.goal_text
    : slides.map((slide) => slide?.text).filter(Boolean).join('\n\n');
  return { text, slides };
}
