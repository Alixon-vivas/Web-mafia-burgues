import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://itwtfazmzeercnhuibny.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_grdxMwURxSwFyI5eBi91SA_ESPOTadi';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

export const MEDIA_BUCKET = 'web-media';
export const WEB_WAITER_ID = '15f22730-d213-402d-9084-6a8b62d48dd8';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
