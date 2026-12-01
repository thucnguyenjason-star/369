import { createClient } from '@supabase/supabase-js';

const defaultUrl = 'https://xbmjghnvfwhrprvyojbn.supabase.co';
const defaultKey = 'sb_publishable_JUKHSK3fpKH8m3fbf-ml2Q_B7dvBsdi';
const configuredUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const configuredKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// Keep the URL and publishable key from the same Supabase project.
export const supabase = configuredUrl && configuredKey
  ? createClient(configuredUrl, configuredKey)
  : createClient(defaultUrl, defaultKey);
