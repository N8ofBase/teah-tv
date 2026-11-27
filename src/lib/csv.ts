import type { MovieInput } from './client';

/** Minimal RFC-4180 CSV parser (quotes, escaped quotes, newlines in quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') inQuotes = false;
      else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const ALIASES: Record<string, keyof MovieInput> = {
  title: 'title',
  name: 'title',
  director: 'director',
  directors: 'director',
  year: 'year',
  released: 'year',
  genre: 'genres',
  genres: 'genres',
  studio: 'studio',
  distributor: 'studio',
  actor: 'actors',
  actors: 'actors',
  cast: 'actors',
  stars: 'actors',
  award: 'awards',
  awards: 'awards',
  synopsis: 'synopsis',
  plot: 'synopsis',
  description: 'synopsis',
  rating: 'rating',
  mpaa: 'rating',
  runtime: 'runtimeMinutes',
  minutes: 'runtimeMinutes',
  format: 'format',
  location: 'location',
  storage: 'location',
  shelf: 'location',
  where: 'location',
};

const LIST_FIELDS = new Set(['genres', 'actors', 'awards']);
const splitList = (s: string) =>
  s.split(/[;|]/).map((x) => x.trim()).filter(Boolean);

/** Turn CSV text into movie records. List columns use ; or | between items. */
export function csvToMovies(text: string): { movies: MovieInput[]; unknownColumns: string[] } {
  const [header, ...rows] = parseCsv(text);
  if (!header) return { movies: [], unknownColumns: [] };
  const keys = header.map((h) => ALIASES[h.trim().toLowerCase()]);
  const unknownColumns = header.filter((_, i) => !keys[i]);
  const movies: MovieInput[] = [];
  for (const r of rows) {
    const m: Record<string, unknown> = {};
    keys.forEach((k, i) => {
      const v = (r[i] ?? '').trim();
      if (!k || !v) return;
      if (LIST_FIELDS.has(k)) m[k] = splitList(v);
      else if (k === 'year' || k === 'runtimeMinutes') {
        const n = parseInt(v, 10);
        if (!Number.isNaN(n)) m[k] = n;
      } else m[k] = v;
    });
    if (typeof m.title === 'string' && m.title) movies.push(m as MovieInput);
  }
  return { movies, unknownColumns };
}

export const CSV_TEMPLATE =
  'title,director,year,genres,studio,actors,awards,rating,runtime,format,location,synopsis\n' +
  '"The Princess Bride",Rob Reiner,1987,Adventure;Comedy;Fantasy,20th Century Fox,"Cary Elwes;Robin Wright;Mandy Patinkin",Hugo Award,PG,98,Blu-ray,Binder 2,"A grandfather reads his grandson a tale of true love."\n';
