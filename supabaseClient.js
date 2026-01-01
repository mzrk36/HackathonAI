
import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Project Credentials
 * Ensure SUPABASE_URL and SUPABASE_ANON_KEY are set in your deployment environment.
 */
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-placeholder.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-placeholder-key';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
