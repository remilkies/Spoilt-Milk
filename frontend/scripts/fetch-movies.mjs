
//   node --env-file=.env scripts/fetch-movies.mjs
//   node scripts/make-movie-page.mjs tt37287335 obsession

import { mkdir, readFile, writeFile } from 'node:fs/promises';

const TOKEN = process.env.TMDB_TOKEN; 
if (!TOKEN) {
  console.error('No TMDB_TOKEN found. Did you create .env and run with --env-file=.env?');
  process.exit(1);
}

const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w500';

// IMDb ids. Keep in sync with horrorWatchlist in main.js (i know this makes my life harder but you have no idea how much more i prefer it this way)
const IDS = [
  'tt28821371',
  'tt34508974',
  'tt2870612', 
  'tt0124102', 
  'tt1703199',
  'tt37287335',
  'tt8772262',
  'tt9731534',
  'tt9764362',
  'tt4267026',
  'tt1029234',
  'tt4003440',
  'tt6081670',
  'tt0145681',
  'tt0251736',
  'tt0397065',
  'tt0373883',
  'tt0245674',
  'tt0093177',
  'tt28443655',
  'tt26470109',
  'tt1148204',
  'tt35672862',
  'tt31170389',
  'tt5792468',
  'tt0125198',
  'tt0387564',
  'tt7772580',
  'tt31184028',
  'tt9701942',
  'tt19705884',
  'tt12358104',
  'tt0242527',
  'tt17351924',
  'tt27802490',
  'tt1735485',
  'tt2548396',
  'tt17526714',
  'tt1457767',
  'tt7784604',
  'tt2798920',
  'tt0435625',
  'tt1060277',
  'tt26657236',
  'tt12749596',
  'tt1038988',
  'tt2428170',
  'tt3567288',
  'tt0185937',
  'tt1922777',
  'tt1031280',
  'tt0432348',
  'tt34890576',
  'tt26581740',
  'tt15791034',
  'tt4160708',
  'tt0083907',
  'tt38984184',
  'tt34381258',
  'tt13345606'

];

async function tmdb(path) {
  const response = await fetch(`${API}${path}`, {
    headers: { accept: 'application/json', Authorization: `Bearer ${TOKEN}` }
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

// start from the existing file so one failed lookup doesn't wipe a good entry
let movies = {};
try {
  movies = JSON.parse(await readFile('data/movies.json', 'utf8'));
} catch { /* first run, nothing there yet */ }

for (const imdbId of IDS) {
  try {
    // 1) IMDb id -> TMDB id (cause imdb is not in TMDB's main movie endpoint and i'm too lazy to do a second lookup ;P)
    const found = await tmdb(`/find/${imdbId}?external_source=imdb_id`);
    const hit = found.movie_results?.[0];
    if (!hit) throw new Error('no movie found for that IMDb id');

    // 2) TMDB id -> full details (genre names live here, not in /find)
    const data = await tmdb(`/movie/${hit.id}`);

    movies[imdbId] = {
      title: data.title || 'Untitled Movie',
      genre: data.genres?.length ? data.genres.map(g => g.name).join(', ') : 'Horror',
      image: data.poster_path ? `${IMG}${data.poster_path}` : '/assets/posters/placeholder.jpg',
      desc: data.overview || 'No description provided yet by the yappers.'
    };
    console.log(`got ${movies[imdbId].title}`);
  } catch (err) {
    console.error(`${imdbId}: ${err.message}, skipping`);
  }
}

if (Object.keys(movies).length === 0) {
  console.error('Nothing fetched, leaving data/movies.json alone.');
  process.exit(1);
}

await mkdir('data', { recursive: true });
await writeFile('data/movies.json', JSON.stringify(movies, null, 2));
console.log('wrote data/movies.json');
