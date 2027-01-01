import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Same Supabase project as Hood League. The anon key is public (row level security protects the
// data); the GitHub build passes it in as EXPO_PUBLIC_SUPABASE_ANON_KEY.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://nkwedlskhnojseeroezm.supabase.co';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const cloudConfigured = anonKey.length > 0;

export const supabase = createClient(url, anonKey || 'missing-anon-key', {
  // Tells the server this version can open locked totes. Without it, it leaves locked rows out, so older versions never
  // trip over them (tools/setup_supabase.py).
  global: { headers: { 'x-totetrack-lock': '1' } },
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});

export const TABLE = 'totetrack_totes';
/** Photos of what's inside totes, one row per photo (base64 JPEG), keyed by file name. */
export const PHOTO_TABLE = 'totetrack_photos';
/** The account's packing lists, one row per user (the whole set as JSON). */
export const LIST_TABLE = 'totetrack_lists';
export const AUTH_REDIRECT = 'totetrack://auth';
