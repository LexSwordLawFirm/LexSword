import { createClient } from '@supabase/supabase-js';
import { supabaseUrl, supabaseAnonKey } from './supabaseClient';

// Separate browser storage key keeps LexSpeak sign-in independent from the existing LexSword portal.
export const englishSupabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { storageKey: 'lexsword-english-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
