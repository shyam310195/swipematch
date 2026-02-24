// ─────────────────────────────────────────────────────────────────────────────
// API Service — calls your Supabase Edge Functions (which securely call
// Google Places + TMDB on the server side, keeping your keys safe)
// ─────────────────────────────────────────────────────────────────────────────

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

const edgeFetch = (fnName, body) =>
  fetch(`${SUPABASE_URL}/functions/v1/${fnName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  }).then((r) => r.json());

// ─── Location ─────────────────────────────────────────────────────────────────
export function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => reject(new Error('Location permission denied')),
      { timeout: 8000 }
    );
  });
}

// ─── Restaurants (Google Places via Edge Function) ────────────────────────────
export async function fetchRestaurants(lat, lng, filters = {}) {
  try {
    const data = await edgeFetch('get-restaurants', { lat, lng, ...filters });

    if (!data.results) throw new Error('No results from Places API');

    return data.results.slice(0, 12).map((place) => ({
      id: place.place_id,
      name: place.name,
      cuisine: formatType(place.types?.[0]),
      rating: place.rating || 4.0,
      price: ['', '$', '$$', '$$$', '$$$$'][place.price_level] || '$$',
      distance: place.distance ? `${place.distance.toFixed(1)} mi` : 'Nearby',
      address: place.vicinity,
      photo: place.photos?.[0]?.photo_reference
        ? `${SUPABASE_URL}/functions/v1/get-place-photo?ref=${place.photos[0].photo_reference}`
        : null,
      tags: (place.types || []).slice(0, 3).map(formatType).filter(Boolean),
      isOpen: place.opening_hours?.open_now,
      totalRatings: place.user_ratings_total,
      color: restaurantColor(place.types?.[0]),
      emoji: restaurantEmoji(place.types?.[0]),
      mapsUrl: `https://www.google.com/maps/place/?q=place_id:${place.place_id}`,
    }));
  } catch (err) {
    console.warn('Places API failed, using fallback data:', err.message);
    return FALLBACK_RESTAURANTS;
  }
}

// ─── Movies (TMDB via Edge Function) ─────────────────────────────────────────
export async function fetchMovies(genreId = null) {
  try {
    const data = await edgeFetch('get-movies', { genreId });

    if (!data.results) throw new Error('No results from TMDB');

    return data.results.slice(0, 12).map((movie) => ({
      id: movie.id,
      name: movie.title,
      genre: TMDB_GENRES[movie.genre_ids?.[0]] || 'Movie',
      rating: (movie.vote_average / 2).toFixed(1),
      duration: '~2h',
      description: movie.overview,
      poster: movie.poster_path
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        : null,
      backdrop: movie.backdrop_path
        ? `https://image.tmdb.org/t/p/w780${movie.backdrop_path}`
        : null,
      releaseYear: movie.release_date?.split('-')[0],
      tags: (movie.genre_ids || []).slice(0, 3).map((id) => TMDB_GENRES[id]).filter(Boolean),
      color: movieColor(movie.genre_ids?.[0]),
      emoji: movieEmoji(movie.genre_ids?.[0]),
    }));
  } catch (err) {
    console.warn('TMDB API failed, using fallback data:', err.message);
    return FALLBACK_MOVIES;
  }
}

// ─── Activities (static but rich) ─────────────────────────────────────────────
export async function fetchActivities() {
  return ACTIVITIES_DATA;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatType = (type) =>
  type ? type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';

const restaurantColor = (type) => {
  const map = {
    japanese_restaurant: '#FF6B6B', italian_restaurant: '#4ECDC4',
    mexican_restaurant: '#FFE66D', american_restaurant: '#A8E6CF',
    indian_restaurant: '#FFB347', chinese_restaurant: '#FF8B94',
    thai_restaurant: '#C3B1E1', french_restaurant: '#96CEB4',
  };
  return map[type] || '#FF9A9E';
};

const restaurantEmoji = (type) => {
  const map = {
    japanese_restaurant: '🍜', italian_restaurant: '🍕',
    mexican_restaurant: '🌮', american_restaurant: '🍔',
    indian_restaurant: '🍛', chinese_restaurant: '🥟',
    thai_restaurant: '🍲', french_restaurant: '🥐',
    sushi_restaurant: '🍱', pizza_restaurant: '🍕',
  };
  return map[type] || '🍽';
};

const movieColor = (genreId) => {
  const map = { 28: '#FF6B6B', 35: '#FFE66D', 27: '#C3B1E1', 10749: '#FF8B94', 878: '#4ECDC4', 18: '#96CEB4', 12: '#A8E6CF' };
  return map[genreId] || '#667EEA';
};

const movieEmoji = (genreId) => {
  const map = { 28: '💥', 35: '😂', 27: '👻', 10749: '❤️', 878: '🚀', 18: '🎭', 12: '🗺' };
  return map[genreId] || '🎬';
};

const TMDB_GENRES = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
  80: 'Crime', 18: 'Drama', 14: 'Fantasy', 27: 'Horror',
  10749: 'Romance', 878: 'Sci-Fi', 53: 'Thriller', 10752: 'War',
};

// ─── Fallback data (shown when APIs unavailable / no keys yet) ─────────────────
const FALLBACK_RESTAURANTS = [
  { id: 'f1', name: 'Sakura Ramen', cuisine: 'Japanese', rating: 4.8, price: '$$', distance: '0.3 mi', tags: ['Noodles', 'Cozy', 'Broth'], color: '#FF6B6B', emoji: '🍜', address: '123 Main St', mapsUrl: '#' },
  { id: 'f2', name: 'La Piazza', cuisine: 'Italian', rating: 4.6, price: '$$$', distance: '0.7 mi', tags: ['Pizza', 'Pasta', 'Wine'], color: '#4ECDC4', emoji: '🍕', address: '456 Oak Ave', mapsUrl: '#' },
  { id: 'f3', name: 'Taco Loco', cuisine: 'Mexican', rating: 4.5, price: '$', distance: '0.2 mi', tags: ['Tacos', 'Burritos', 'Spicy'], color: '#FFE66D', emoji: '🌮', address: '789 Elm St', mapsUrl: '#' },
  { id: 'f4', name: 'The Burger Lab', cuisine: 'American', rating: 4.7, price: '$$', distance: '0.5 mi', tags: ['Burgers', 'Fries', 'Shakes'], color: '#A8E6CF', emoji: '🍔', address: '321 Pine Rd', mapsUrl: '#' },
  { id: 'f5', name: 'Spice Garden', cuisine: 'Indian', rating: 4.9, price: '$$', distance: '1.1 mi', tags: ['Curry', 'Naan', 'Vegan'], color: '#FFB347', emoji: '🍛', address: '654 Maple Dr', mapsUrl: '#' },
  { id: 'f6', name: 'Dragon Palace', cuisine: 'Chinese', rating: 4.4, price: '$$', distance: '0.9 mi', tags: ['Dim Sum', 'Noodles', 'Family'], color: '#FF8B94', emoji: '🥟', address: '987 Cedar Ln', mapsUrl: '#' },
];

const FALLBACK_MOVIES = [
  { id: 'm1', name: 'Cosmic Drift', genre: 'Sci-Fi', rating: 4.7, duration: '2h 14m', tags: ['Action', 'Space', 'Epic'], color: '#4ECDC4', emoji: '🚀', description: 'An epic journey through the cosmos.' },
  { id: 'm2', name: 'The Last Garden', genre: 'Romance', rating: 4.5, duration: '1h 58m', tags: ['Emotional', 'Beautiful'], color: '#FF8B94', emoji: '🌸', description: 'A love story that transcends time.' },
  { id: 'm3', name: 'Heist Protocol', genre: 'Thriller', rating: 4.8, duration: '2h 3m', tags: ['Suspense', 'Twists', 'Smart'], color: '#667EEA', emoji: '💎', description: 'The perfect crime — until it isn\'t.' },
  { id: 'm4', name: 'Laugh Track', genre: 'Comedy', rating: 4.3, duration: '1h 45m', tags: ['Funny', 'Feel-good'], color: '#FFE66D', emoji: '😂', description: 'Nonstop laughs from start to finish.' },
  { id: 'm5', name: 'Darkwood', genre: 'Horror', rating: 4.6, duration: '1h 52m', tags: ['Scary', 'Atmospheric'], color: '#C3B1E1', emoji: '👻', description: 'Something lurks in the darkness.' },
  { id: 'm6', name: 'Mesa Verde', genre: 'Western', rating: 4.4, duration: '2h 22m', tags: ['Epic', 'Gritty'], color: '#FFB347', emoji: '🤠', description: 'A lone rider seeks justice.' },
];

const ACTIVITIES_DATA = [
  { id: 'a1', name: 'Escape Room', type: 'Indoor', rating: 4.9, price: '$$$', duration: '1h', tags: ['Puzzles', 'Team', 'Thrilling'], color: '#FEB692', emoji: '🔐' },
  { id: 'a2', name: 'Mini Golf', type: 'Outdoor', rating: 4.6, price: '$', duration: '1h', tags: ['Fun', 'Competitive', 'Chill'], color: '#96FBC4', emoji: '⛳' },
  { id: 'a3', name: 'Bowling Night', type: 'Sport', rating: 4.5, price: '$$', duration: '2h', tags: ['Classic', 'Social'], color: '#A1C4FD', emoji: '🎳' },
  { id: 'a4', name: 'Karaoke Bar', type: 'Entertainment', rating: 4.7, price: '$$', duration: '2-3h', tags: ['Singing', 'Fun', 'Silly'], color: '#FBC2EB', emoji: '🎤' },
  { id: 'a5', name: 'Board Game Café', type: 'Indoor', rating: 4.8, price: '$', duration: '3h', tags: ['Strategy', 'Chill', 'Social'], color: '#84FAB0', emoji: '🎲' },
  { id: 'a6', name: 'Hiking Trail', type: 'Outdoor', rating: 4.6, price: 'Free', duration: '2-4h', tags: ['Nature', 'Exercise', 'Scenic'], color: '#A8EDEA', emoji: '🥾' },
  { id: 'a7', name: 'Pottery Class', type: 'Creative', rating: 4.7, price: '$$$', duration: '2h', tags: ['Creative', 'Relaxing', 'Unique'], color: '#FCCB90', emoji: '🏺' },
  { id: 'a8', name: 'Comedy Show', type: 'Entertainment', rating: 4.8, price: '$$', duration: '1.5h', tags: ['Funny', 'Live', 'Social'], color: '#E0C3FC', emoji: '🎭' },
];
