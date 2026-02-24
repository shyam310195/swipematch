// supabase/functions/get-restaurants/index.ts
// Deploy with: supabase functions deploy get-restaurants
// Set secret with: supabase secrets set GOOGLE_PLACES_KEY=your_key_here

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
    const { lat, lng, radius = 1500, type = 'restaurant', minRating, maxPrice } = await req.json();

    const GOOGLE_KEY = Deno.env.get('GOOGLE_PLACES_KEY');
    if (!GOOGLE_KEY) throw new Error('Google Places API key not configured');

    let url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json`
      + `?location=${lat},${lng}`
      + `&radius=${radius}`
      + `&type=${type}`
      + `&key=${GOOGLE_KEY}`;

    if (maxPrice) url += `&maxprice=${maxPrice}`;

    const response = await fetch(url);
    const data = await response.json();

    // Calculate distance for each result
    const results = (data.results || []).map((place: any) => {
      const plat = place.geometry.location.lat;
      const plng = place.geometry.location.lng;
      const distKm = Math.sqrt(Math.pow(plat - lat, 2) + Math.pow(plng - lng, 2)) * 111;
      const distMi = distKm * 0.621371;
      return { ...place, distance: distMi };
    });

    // Filter by min rating if requested
    const filtered = minRating
      ? results.filter((r: any) => r.rating >= minRating)
      : results;

    return new Response(JSON.stringify({ results: filtered }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
