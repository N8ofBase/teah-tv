import { cleanList, type Movie, type MovieInput } from './client';

/** CSV/TSV parser (quotes, escaped quotes, newlines in quotes). Delimiter is auto-detected. */
export function parseTable(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delim = (firstLine.match(/\t/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? '\t' : ',';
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
    } else if (c === '"' && cell === '') inQuotes = true;
    else if (c === delim) {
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

type Field = keyof MovieInput;

const ALIASES: Record<string, Field> = {
  title: 'title', name: 'title', movie: 'title', 'movie title': 'title',
  type: 'mediaType', 'media type': 'mediaType', kind: 'mediaType',
  director: 'director', directors: 'director', 'directed by': 'director',
  year: 'year', released: 'year', 'release year': 'year',
  genre: 'genres', genres: 'genres',
  studio: 'studio', distributor: 'studio', production: 'studio',
  actor: 'actors', actors: 'actors', cast: 'actors', stars: 'actors', starring: 'actors',
  award: 'awards', awards: 'awards',
  synopsis: 'synopsis', plot: 'synopsis', description: 'synopsis', summary: 'synopsis',
  rating: 'rating', mpaa: 'rating', 'mpaa rating': 'rating', rated: 'rating',
  runtime: 'runtimeMinutes', minutes: 'runtimeMinutes', length: 'runtimeMinutes',
  format: 'format', disc: 'format', media: 'format',
  edition: 'edition', version: 'edition',
  barcode: 'barcode', upc: 'barcode', ean: 'barcode',
  notes: 'notes', note: 'notes', comments: 'notes',
  location: 'location', storage: 'location', shelf: 'location', where: 'location', binder: 'location',
  favorite: 'favorite', favourite: 'favorite',
};

const LIST_FIELDS = new Set<Field>(['genres', 'actors', 'awards']);
const INT_FIELDS = new Set<Field>(['year', 'runtimeMinutes']);
const splitList = (s: string) => s.split(/[;|]/).map((x) => x.trim()).filter(Boolean);
const headerKey = (h: string) => h.trim().toLowerCase().replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ');

/** Turn spreadsheet text into movie records. List columns use ; or | between items. */
export function tableToMovies(text: string): { movies: MovieInput[]; unknownColumns: string[] } {
  const [header, ...rows] = parseTable(text);
  if (!header) return { movies: [], unknownColumns: [] };
  const keys = header.map((h) => ALIASES[headerKey(h)]);
  const unknownColumns = header.filter((h, i) => !keys[i] && h.trim());
  const movies: MovieInput[] = [];
  for (const r of rows) {
    const m: Record<string, unknown> = {};
    keys.forEach((k, i) => {
      const v = (r[i] ?? '').trim();
      if (!k || !v) return;
      if (LIST_FIELDS.has(k)) m[k] = splitList(v);
      else if (INT_FIELDS.has(k)) {
        const n = parseInt(v.replace(/[^\d]/g, ''), 10);
        if (!Number.isNaN(n)) m[k] = n;
      } else if (k === 'favorite') m[k] = /^(y|yes|true|1|x|♥)$/i.test(v);
      else m[k] = v;
    });
    if (typeof m.title === 'string' && m.title) movies.push(m as MovieInput);
  }
  return { movies, unknownColumns };
}

export const EXPORT_COLUMNS: [string, Field][] = [
  ['title', 'title'], ['type', 'mediaType'], ['year', 'year'], ['director', 'director'],
  ['genres', 'genres'], ['studio', 'studio'], ['actors', 'actors'], ['awards', 'awards'],
  ['rating', 'rating'], ['runtime', 'runtimeMinutes'], ['format', 'format'], ['edition', 'edition'],
  ['location', 'location'], ['barcode', 'barcode'], ['favorite', 'favorite'], ['notes', 'notes'],
  ['synopsis', 'synopsis'],
];

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Spreadsheet backup of the whole catalog, in the same shape the importer reads. */
export function moviesToCsv(movies: Movie[]): string {
  const lines = [EXPORT_COLUMNS.map(([h]) => h).join(',')];
  for (const m of movies) {
    lines.push(
      EXPORT_COLUMNS.map(([, k]) => {
        const v = m[k as keyof Movie];
        if (LIST_FIELDS.has(k)) return csvCell(cleanList(v as (string | null)[]).join('; '));
        if (k === 'favorite') return v ? 'yes' : '';
        return csvCell(v);
      }).join(','),
    );
  }
  return lines.join('\n') + '\n';
}

export const CSV_TEMPLATE =
  EXPORT_COLUMNS.map(([h]) => h).join(',') + '\n' +
  '"The Princess Bride",Movie,1987,Rob Reiner,Adventure; Comedy; Fantasy,20th Century Fox,"Cary Elwes; Robin Wright; Mandy Patinkin",Hugo Award,PG,98,Blu-ray,25th Anniversary,Binder 2,,yes,"Teah\'s favorite","A grandfather reads his grandson a tale of true love."\n' +
  'Planet Earth,TV Series,2006,Alastair Fothergill,Documentary,BBC,David Attenborough,Emmy Award,TV-G,550,DVD,,TV stand 2,,,,\n';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(the|a|an)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Find an existing title: same normalized title, and same year when both have one. */
export function findMatch(movies: Movie[], title: string, year?: number | null): Movie | undefined {
  const t = norm(title);
  const same = movies.filter((m) => norm(m.title) === t);
  if (!same.length) return undefined;
  return (year && same.find((m) => m.year === year)) || (same.some((m) => m.year && year && m.year !== year) ? undefined : same[0]);
}

/** Only the fields the spreadsheet actually filled in, so an update never blanks existing details. */
export function filledFields(m: MovieInput): Partial<MovieInput> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(m)) {
    if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) continue;
    out[k] = v;
  }
  return out as Partial<MovieInput>;
}

/** "The.Iron.Giant.1999.1080p.BluRay.x264.mp4" -> { title: "The Iron Giant", year: 1999 } */
export function parseFileName(name: string): { title: string; year?: number } {
  let base = name.replace(/\.[^.]+$/, '').replace(/[._]+/g, ' ').replace(/\s+/g, ' ').trim();
  // Use the last plausible year that has some title before it ("2001 A Space Odyssey (1968)").
  let year: number | undefined;
  let cut = 0;
  const maxYear = new Date().getFullYear() + 1;
  for (const m of base.matchAll(/(?:^|[\s([-])((?:18|19|20)\d{2})(?=$|[\s)\]-])/g)) {
    const y = Number(m[1]);
    const before = base.slice(0, m.index ?? 0).trim();
    if (y >= 1888 && y <= maxYear && before) {
      year = y;
      cut = m.index ?? 0;
    }
  }
  if (year !== undefined) base = base.slice(0, cut);
  base = base.replace(/\b(1080p|720p|2160p|4k|uhd|bluray|blu ray|brrip|bdrip|dvdrip|webrip|web dl|hdtv|x264|x265|hevc|h264|aac|dts|remux|proper|extended|unrated)\b.*$/i, '');
  const title = base.replace(/[\s\-([]+$/, '').trim();
  return { title: title || name, year };
}
