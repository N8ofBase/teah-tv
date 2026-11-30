import { useCallback, useEffect, useMemo, useState } from 'react';
import { client, listAllMovies, type Movie, type MovieInput } from './lib/client';
import { removeFile } from './lib/media';
import {
  allDecades,
  allLocations,
  allGenres,
  applyFilters,
  emptyFilters,
  SEARCH_FIELDS,
  type Filters,
  type SearchField,
  type SortKey,
} from './lib/search';
import { MovieCard } from './components/MovieCard';
import { MovieDetail } from './components/MovieDetail';
import { MovieEditor } from './components/MovieEditor';
import { Player } from './components/Player';
import { ImportDialog } from './components/ImportDialog';
import { UploadDialog } from './components/UploadDialog';
import { AddHub } from './components/AddHub';
import { PoweredBy } from './components/PoweredBy';
import { moviesToCsv } from './lib/csv';

interface Props {
  signOut?: () => void;
  userEmail?: string;
}

type Dialog =
  | { kind: 'detail'; id: string }
  | { kind: 'edit'; id?: string }
  | { kind: 'play'; id: string }
  | { kind: 'import' }
  | { kind: 'upload' }
  | { kind: 'hub' }
  | null;

export default function App({ signOut, userEmail }: Props) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [dialog, setDialog] = useState<Dialog>(null);

  const reload = useCallback(async () => {
    try {
      setMovies(await listAllMovies());
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const shown = useMemo(() => applyFilters(movies, filters), [movies, filters]);
  const genres = useMemo(() => allGenres(movies), [movies]);
  const decades = useMemo(() => allDecades(movies), [movies]);
  const locations = useMemo(() => allLocations(movies), [movies]);
  const watchable = useMemo(() => movies.filter((m) => m.videoKey), [movies]);
  const byId = (id?: string) => movies.find((m) => m.id === id);

  const patch = (p: Partial<Filters>) => setFilters((f) => ({ ...f, ...p }));

  async function saveMovie(input: MovieInput, id?: string, stay = false) {
    const res = id ? await client.models.Movie.update({ id, ...input }) : await client.models.Movie.create(input);
    if (res.errors?.length) throw new Error(res.errors.map((e) => e.message).join('; '));
    await reload();
    if (res.data && !stay) setDialog({ kind: 'detail', id: res.data.id });
  }

  function exportCsv() {
    const blob = new Blob([moviesToCsv(movies)], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `teah-tv-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function deleteMovie(m: Movie) {
    if (!window.confirm(`Remove "${m.title}" from the vault? This also deletes its digital copy.`)) return;
    await Promise.all([removeFile(m.videoKey), removeFile(m.posterKey)]);
    await client.models.Movie.delete({ id: m.id });
    setDialog(null);
    await reload();
  }

  async function toggleFavorite(m: Movie) {
    await client.models.Movie.update({ id: m.id, favorite: !m.favorite });
    await reload();
  }

  function play(m: Movie) {
    setDialog({ kind: 'play', id: m.id });
    client.models.Movie.update({ id: m.id, lastWatchedAt: new Date().toISOString() }).then(reload);
  }

  function playRandom() {
    // Prefer movies that match the current search, so "random comedy" works too.
    const pool = shown.filter((m) => m.videoKey);
    const from = pool.length ? pool : watchable;
    if (!from.length) return;
    play(from[Math.floor(Math.random() * from.length)]);
  }

  function surpriseMe() {
    const from = shown.length ? shown : movies;
    if (from.length) setDialog({ kind: 'detail', id: from[Math.floor(Math.random() * from.length)].id });
  }

  const current = dialog && 'id' in dialog ? byId(dialog.id) : undefined;
  const isFiltered =
    filters.query || filters.genre || filters.decade || filters.location || filters.onlyWatchable || filters.onlyFavorites;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="/teah-tv-logo.png" alt="" className="brand-logo" />
          <span className="brand-name">Teah TV</span>
        </div>
        <div className="top-actions">
          <button
            className="btn btn-primary btn-random"
            onClick={playRandom}
            disabled={!watchable.length}
            title={watchable.length ? 'Play a random movie' : 'Upload a digital copy to enable'}
          >
            🎲 Play random movie
          </button>
          <button className="btn" onClick={() => setDialog({ kind: 'hub' })}>
            + Add
          </button>
          <details className="menu">
            <summary className="btn">⋯</summary>
            <div className="menu-list">
              <button onClick={() => setDialog({ kind: 'edit' })}>Type in a title</button>
              <button onClick={() => setDialog({ kind: 'import' })}>Import a list</button>
              <button onClick={() => setDialog({ kind: 'upload' })}>Upload digital files</button>
              <button onClick={exportCsv} disabled={!movies.length}>Export to spreadsheet</button>
              <button onClick={surpriseMe}>Surprise me (any movie)</button>
              {userEmail ? <span className="muted small">{userEmail}</span> : null}
              <button onClick={signOut}>Sign out</button>
            </div>
          </details>
        </div>
      </header>

      <section className="search">
        <div className="search-row">
          <select
            value={filters.field}
            onChange={(e) => patch({ field: e.target.value as SearchField })}
            aria-label="Search in"
          >
            {SEARCH_FIELDS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          <input
            type="search"
            placeholder="Search titles, directors, actors, studios, awards, locations…"
            value={filters.query}
            onChange={(e) => patch({ query: e.target.value })}
            autoFocus
          />
        </div>
        <div className="filter-row">
          <select value={filters.genre} onChange={(e) => patch({ genre: e.target.value })} aria-label="Genre">
            <option value="">All genres</option>
            {genres.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <select value={filters.decade} onChange={(e) => patch({ decade: e.target.value })} aria-label="Decade">
            <option value="">Any year</option>
            {decades.map((d) => (
              <option key={d} value={d}>
                {d}s
              </option>
            ))}
          </select>
          {locations.length ? (
            <select value={filters.location} onChange={(e) => patch({ location: e.target.value })} aria-label="Location">
              <option value="">Any location</option>
              {locations.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          ) : null}
          <select value={filters.sort} onChange={(e) => patch({ sort: e.target.value as SortKey })} aria-label="Sort">
            <option value="title">A to Z</option>
            <option value="year-desc">Newest first</option>
            <option value="year-asc">Oldest first</option>
            <option value="director">By director</option>
            <option value="added">Recently added</option>
          </select>
          <label className="toggle">
            <input
              type="checkbox"
              checked={filters.onlyWatchable}
              onChange={(e) => patch({ onlyWatchable: e.target.checked })}
            />
            Watchable now
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={filters.onlyFavorites}
              onChange={(e) => patch({ onlyFavorites: e.target.checked })}
            />
            Favorites
          </label>
          {isFiltered ? (
            <button className="link" onClick={() => setFilters({ ...emptyFilters, sort: filters.sort })}>
              Clear
            </button>
          ) : null}
        </div>
        <p className="muted small">
          {loading
            ? 'Opening the vault…'
            : `${shown.length} of ${movies.length} movies · ${watchable.length} ready to stream`}
        </p>
      </section>

      {error ? <p className="error">{error}</p> : null}

      {!loading && movies.length === 0 ? (
        <div className="empty">
          <h2>The vault is empty</h2>
          <p>Type in a title, import her whole list from a spreadsheet, or upload a batch of digital movies.</p>
          <div className="detail-actions center">
            <button className="btn btn-primary" onClick={() => setDialog({ kind: 'edit' })}>
              ✍️ Type it in
            </button>
            <button className="btn" onClick={() => setDialog({ kind: 'import' })}>
              📋 Import a list
            </button>
            <button className="btn" onClick={() => setDialog({ kind: 'upload' })}>
              ⬆️ Upload files
            </button>
          </div>
        </div>
      ) : (
        <main className="grid">
          {shown.map((m) => (
            <MovieCard key={m.id} movie={m} onOpen={() => setDialog({ kind: 'detail', id: m.id })} />
          ))}
        </main>
      )}

      <footer className="site-footer">
        <PoweredBy />
      </footer>

      {dialog?.kind === 'detail' && current ? (
        <MovieDetail
          movie={current}
          onClose={() => setDialog(null)}
          onPlay={() => play(current)}
          onEdit={() => setDialog({ kind: 'edit', id: current.id })}
          onDelete={() => deleteMovie(current)}
          onToggleFavorite={() => toggleFavorite(current)}
          onSearch={(field, value) => {
            setFilters({ ...emptyFilters, field, query: value, sort: filters.sort });
            setDialog(null);
          }}
        />
      ) : null}
      {dialog?.kind === 'edit' ? (
        <MovieEditor
          movie={current}
          onClose={() => setDialog(current ? { kind: 'detail', id: current.id } : null)}
          onSave={(input, stay) => saveMovie(input, current?.id, stay)}
          locations={locations}
          existing={movies}
        />
      ) : null}
      {dialog?.kind === 'play' && current ? <Player movie={current} onClose={() => setDialog(null)} /> : null}
      {dialog?.kind === 'import' ? <ImportDialog existing={movies} onClose={() => setDialog(null)} onDone={reload} /> : null}
      {dialog?.kind === 'upload' ? <UploadDialog existing={movies} onClose={() => setDialog(null)} onDone={reload} /> : null}
      {dialog?.kind === 'hub' ? (
        <AddHub onClose={() => setDialog(null)} onPick={(m) => setDialog(m === 'type' ? { kind: 'edit' } : { kind: m })} />
      ) : null}
    </div>
  );
}
