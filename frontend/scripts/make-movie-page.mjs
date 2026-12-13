

import fs from 'node:fs/promises';
import path from 'node:path';

const rootDir = process.cwd();
const templatePath = path.join(rootDir, 'templates', 'movie-page.template.html');
const moviesJsonPath = path.join(rootDir, 'data', 'movies.json');
const outDir = path.join(rootDir, 'movies');

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function toSlug(input = '') {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const args = process.argv.slice(2);
const force = args.includes('--force');
const positional = args.filter((a) => !a.startsWith('--'));

const imdbId = positional[0];
const customSlug = positional[1];

if (!imdbId) {
  console.error('Usage: node scripts/make-movie-page.mjs <imdbId> [slug] [--force]');
  process.exit(1);
}

let moviesData = {};
try {
  const raw = await fs.readFile(moviesJsonPath, 'utf8');
  moviesData = JSON.parse(raw);
} catch {
  console.warn('No data/movies.json found yet; generating with blank metadata.');
}

const movie = moviesData[imdbId] || {};
const title = movie.title || imdbId;
const genre = movie.genre || '';
const desc = movie.desc || '';
// Strip leading slash if movies.json uses "/assets/..." so "../assets/..." works cleanly
const poster = (movie.image || '').replace(/^\/+/, '');
const slug = toSlug(customSlug || title || imdbId);
const outFile = path.join(outDir, `${slug}.html`);

await fs.mkdir(outDir, { recursive: true });

try {
  await fs.access(outFile);
  if (!force) {
    console.error(`Skipped: ${outFile} already exists. Pass --force to overwrite.`);
    process.exit(1);
  }
} catch {
  // File does not exist yet—good to create
}

let html = await fs.readFile(templatePath, 'utf8');
const replacements = {
  '{{IMDB_ID}}': escapeHtml(imdbId),
  '{{TITLE}}': escapeHtml(title),
  '{{GENRE}}': escapeHtml(genre),
  '{{DESC}}': escapeHtml(desc),
  '{{POSTER}}': escapeHtml(poster),
};

for (const [token, val] of Object.entries(replacements)) {
  html = html.replaceAll(token, val);
}

await fs.writeFile(outFile, html, 'utf8');
console.log(`Generated ${path.relative(rootDir, outFile)}`);