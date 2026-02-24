// supabase/functions/get-movies/index.ts
// Deploy with: supabase functions deploy get-movies
// Set secret with: supabase secrets set TMDB_API_KEY=your_key_here

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { genreId, page = 1 } = await req.json();

    const TMDB_KEY = Deno.env.get('TMDB_API_KEY');
    if (!TMDB_KEY) throw new Error('TMDB API key not configured');

    let url = `https://api.themoviedb.org/3/movie/now_playing`
      + `?api_key=${TMDB_KEY}&language=en-US&page=${page}`;

    if (genreId) url += `&with_genres=${genreId}`;

    const response = await fetch(url);
    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
