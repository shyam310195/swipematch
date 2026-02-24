import { createClient } from '@supabase/supabase-js';

// ─────────────────────────────────────────────────────────────────────────────
// STEP 1: Replace these with your actual Supabase credentials
// You get these from: https://supabase.com → Your Project → Settings → API
// ─────────────────────────────────────────────────────────────────────────────
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});

// ─── Sessions ─────────────────────────────────────────────────────────────────
export async function createSession({ hostName, category, threshold, lat, lng }) {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const { data, error } = await supabase
    .from('sessions')
    .insert({ code, host_name: hostName, category, threshold, location_lat: lat, location_lng: lng })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function joinSession(code) {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('code', code.toUpperCase())
    .single();
  if (error) throw new Error('Session not found. Check the code and try again.');
  return data;
}

export async function addMember(sessionId, userName) {
  const { data, error } = await supabase
    .from('session_members')
    .insert({ session_id: sessionId, user_name: userName })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getMembers(sessionId) {
  const { data, error } = await supabase
    .from('session_members')
    .select('*')
    .eq('session_id', sessionId);
  if (error) throw error;
  return data || [];
}

// ─── Votes ────────────────────────────────────────────────────────────────────
export async function castVote(sessionId, userName, itemId, direction) {
  // Upsert so a user can change their mind
  const { error } = await supabase
    .from('votes')
    .upsert({ session_id: sessionId, user_name: userName, item_id: String(itemId), direction },
      { onConflict: 'session_id,user_name,item_id' });
  if (error) throw error;
}

export async function getVotesForItem(sessionId, itemId) {
  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('session_id', sessionId)
    .eq('item_id', String(itemId));
  if (error) throw error;
  return data || [];
}

// ─── Matches ──────────────────────────────────────────────────────────────────
export async function saveMatch(sessionId, itemId, itemData) {
  const { error } = await supabase
    .from('matches')
    .upsert({ session_id: sessionId, item_id: String(itemId), item_data: itemData },
      { onConflict: 'session_id,item_id' });
  if (error) throw error;
}

export async function getMatchHistory() {
  const { data, error } = await supabase
    .from('matches')
    .select('*, sessions(code, category, host_name)')
    .order('matched_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return data || [];
}
