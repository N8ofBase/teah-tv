import { cleanList, type Movie } from './client';

export type SearchField = 'all' | 'title' | 'director' | 'year' | 'genre' | 'studio' | 'actor' | 'award' | 'location';

export const SEARCH_FIELDS: { value: SearchField; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'title', label: 'Title' },
  { value: 'director', label: 'Director' },
  { value: 'year', label: 'Year' },
  { value: 'genre', label: 'Genre' },
  { value: 'studio', label: 'Studio' },
  { value: 'actor', label: 'Actor' },
  { value: 'award', label: 'Award' },
  { value: 'location', label: 'Location' },
];

export type SortKey = 'title' | 'year-desc' | 'year-asc' | 'added' | 'director';

export interface Filters {
  query: string;
  field: SearchField;
  genre: string;
  decade: string; // "1990" or ""
  location: string;
  onlyWatchable: boolean;
  onlyFavorites: boolean;
  sort: SortKey;
}

export const emptyFilters: Filters = {
  query: '',
  field: 'all',
  genre: '',
  decade: '',
  location: '',
  onlyWatchable: false,
  onlyFavorites: false,
  sort: 'title',
};

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

function fieldValues(m: Movie, field: SearchField): string[] {
  switch (field) {
    case 'title':
      return [m.title];
    case 'director':
      return [m.director ?? ''];
    case 'year':
      return [m.year ? String(m.year) : ''];
    case 'genre':
      return cleanList(m.genres);
    case 'studio':
      return [m.studio ?? ''];
    case 'actor':
      return cleanList(m.actors);
    case 'award':
      return cleanList(m.awards);
    case 'location':
      return [m.location ?? ''];
    case 'all':
      return [
        m.title,
        m.director ?? '',
        m.year ? String(m.year) : '',
        m.studio ?? '',
        m.location ?? '',
        m.edition ?? '',
        m.notes ?? '',
        m.barcode ?? '',
        m.mediaType ?? '',
        m.format ?? '',
        m.synopsis ?? '',
        ...cleanList(m.genres),
        ...cleanList(m.actors),
        ...cleanList(m.awards),
      ];
  }
}

/** Every word of the query must appear somewhere in the chosen field(s). */
export function matches(m: Movie, query: string, field: SearchField): boolean {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = norm(fieldValues(m, field).join(' | '));
  return words.every((w) => hay.includes(w));
}

const sortTitle = (t: string) => norm(t).replace(/^(the|a|an)\s+/, '');

export function applyFilters(movies: Movie[], f: Filters): Movie[] {
  const out = movies.filter((m) => {
    if (!matches(m, f.query, f.field)) return false;
    if (f.genre && !cleanList(m.genres).some((g) => norm(g) === norm(f.genre))) return false;
    if (f.decade && !(m.year && Math.floor(m.year / 10) * 10 === Number(f.decade))) return false;
    if (f.location && norm(m.location ?? '') !== norm(f.location)) return false;
    if (f.onlyWatchable && !m.videoKey) return false;
    if (f.onlyFavorites && !m.favorite) return false;
    return true;
  });
  const cmp: Record<SortKey, (a: Movie, b: Movie) => number> = {
    title: (a, b) => sortTitle(a.title).localeCompare(sortTitle(b.title)),
    'year-desc': (a, b) => (b.year ?? 0) - (a.year ?? 0),
    'year-asc': (a, b) => (a.year ?? 9999) - (b.year ?? 9999),
    added: (a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
    director: (a, b) => (a.director ?? '~').localeCompare(b.director ?? '~'),
  };
  return out.sort(cmp[f.sort]);
}

export function allGenres(movies: Movie[]): string[] {
  const set = new Map<string, string>();
  movies.forEach((m) => cleanList(m.genres).forEach((g) => set.set(norm(g), g)));
  return [...set.values()].sort((a, b) => a.localeCompare(b));
}

export function allLocations(movies: Movie[]): string[] {
  const set = new Map<string, string>();
  movies.forEach((m) => m.location?.trim() && set.set(norm(m.location), m.location.trim()));
  return [...set.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function allDecades(movies: Movie[]): number[] {
  const set = new Set<number>();
  movies.forEach((m) => m.year && set.add(Math.floor(m.year / 10) * 10));
  return [...set].sort((a, b) => b - a);
}
