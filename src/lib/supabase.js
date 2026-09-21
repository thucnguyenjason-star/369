import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xbmjghnvfwhrprvyojbn.supabase.co';
const supabaseKey = 'sb_publishable_JUKHSK3fpKH8m3fbf-ml2Q_B7dvBsdi';

export const supabase = createClient(supabaseUrl, supabaseKey);
