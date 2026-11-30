import { useRef, useState, type FormEvent } from 'react';
import { cleanList, type Movie, type MovieInput } from '../lib/client';
import { findMatch } from '../lib/csv';
import { removeFile, uploadFile } from '../lib/media';
import { Modal } from './Modal';

interface Props {
  movie?: Movie;
  existing: Movie[];
  locations?: string[];
  onClose: () => void;
  /** stay=true means "save and add another": the parent keeps this editor open. */
  onSave: (input: MovieInput, stay: boolean) => Promise<void>;
}

export const MEDIA_TYPES = ['Movie', 'TV Series', 'Documentary', 'Concert', 'Short', 'Other'];
export const FORMATS = ['Digital', '4K UHD', 'Blu-ray', 'DVD', 'VHS', 'Laserdisc'];

const join = (l: (string | null)[] | null | undefined) => cleanList(l).join(', ');
const split = (s: string) => s.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
const toInt = (s: string) => {
  const n = parseInt(s, 10);
  return Number.isNaN(n) ? null : n;
};

const blank = (keep?: { mediaType: string; format: string; location: string }) => ({
  title: '',
  mediaType: keep?.mediaType ?? 'Movie',
  director: '',
  year: '',
  genres: '',
  studio: '',
  actors: '',
  awards: '',
  rating: '',
  runtime: '',
  format: keep?.format ?? '',
  edition: '',
  location: keep?.location ?? '',
  barcode: '',
  synopsis: '',
  notes: '',
});

const fromMovie = (m: Movie) => ({
  title: m.title,
  mediaType: m.mediaType ?? 'Movie',
  director: m.director ?? '',
  year: m.year ? String(m.year) : '',
  genres: join(m.genres),
  studio: m.studio ?? '',
  actors: join(m.actors),
  awards: join(m.awards),
  rating: m.rating ?? '',
  runtime: m.runtimeMinutes ? String(m.runtimeMinutes) : '',
  format: m.format ?? '',
  edition: m.edition ?? '',
  location: m.location ?? '',
  barcode: m.barcode ?? '',
  synopsis: m.synopsis ?? '',
  notes: m.notes ?? '',
});

export function MovieEditor({ movie, existing, locations = [], onClose, onSave }: Props) {
  const [f, setF] = useState(movie ? fromMovie(movie) : blank());
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [removeVideo, setRemoveVideo] = useState(false);
  const [progress, setProgress] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState<string[]>([]);
  const [formKey, setFormKey] = useState(0); // resets the file inputs
  const titleRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const dup = !movie && f.title.trim() ? findMatch(existing, f.title, toInt(f.year)) : undefined;

  async function save(stay: boolean) {
    if (!f.title.trim()) return setError('A title is needed.');
    setBusy(true);
    setError(undefined);
    try {
      let posterKey = movie?.posterKey ?? null;
      let videoKey = movie?.videoKey ?? null;
      if (posterFile) {
        setProgress('Uploading poster…');
        const key = await uploadFile('posters', posterFile);
        await removeFile(posterKey);
        posterKey = key;
      }
      if (videoFile) {
        const key = await uploadFile('movies', videoFile, (p) => setProgress(`Uploading video… ${p}%`));
        await removeFile(videoKey);
        videoKey = key;
      } else if (removeVideo) {
        await removeFile(videoKey);
        videoKey = null;
      }
      setProgress('Saving…');
      await onSave(
        {
          title: f.title.trim(),
          mediaType: f.mediaType || null,
          director: f.director.trim() || null,
          year: toInt(f.year),
          genres: split(f.genres),
          studio: f.studio.trim() || null,
          actors: split(f.actors),
          awards: split(f.awards),
          rating: f.rating.trim() || null,
          runtimeMinutes: toInt(f.runtime),
          format: f.format.trim() || null,
          edition: f.edition.trim() || null,
          location: f.location.trim() || null,
          barcode: f.barcode.trim() || null,
          synopsis: f.synopsis.trim() || null,
          notes: f.notes.trim() || null,
          posterKey,
          videoKey,
          favorite: movie?.favorite ?? false,
          lastWatchedAt: movie?.lastWatchedAt ?? null,
        },
        stay,
      );
      if (stay) {
        // Keep type, format and location: cataloging usually goes one shelf or binder at a time.
        setSaved((s) => [f.title.trim(), ...s]);
        setF(blank(f));
        setPosterFile(null);
        setVideoFile(null);
        setFormKey((k) => k + 1);
        titleRef.current?.focus();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
      setProgress(undefined);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(false);
  };

  return (
    <Modal onClose={busy ? () => undefined : onClose} wide>
      <form className="editor" onSubmit={submit} key={formKey}>
        <h2>{movie ? `Edit ${movie.title}` : 'Add a title'}</h2>
        {saved.length ? (
          <p className="saved-note">
            ✓ Saved {saved.length === 1 ? `"${saved[0]}"` : `${saved.length} titles (latest: "${saved[0]}")`}. Type,
            format and location carry over for the next one.
          </p>
        ) : null}

        <fieldset>
          <legend>The basics</legend>
          <div className="grid3">
            <label className="span2">
              Title *
              <input ref={titleRef} value={f.title} onChange={set('title')} autoFocus required />
              {dup ? <span className="warn small">Already in the vault: {dup.title}{dup.year ? ` (${dup.year})` : ''}{dup.location ? `, ${dup.location}` : ''}</span> : null}
            </label>
            <label>
              Type
              <select value={f.mediaType} onChange={set('mediaType')}>
                {MEDIA_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Year
              <input value={f.year} onChange={set('year')} inputMode="numeric" placeholder="1994" />
            </label>
            <label>
              Director
              <input value={f.director} onChange={set('director')} />
            </label>
            <label>
              Studio
              <input value={f.studio} onChange={set('studio')} />
            </label>
            <label className="span3">
              Genres <small>(separate with commas)</small>
              <input value={f.genres} onChange={set('genres')} placeholder="Comedy, Family" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Cast and honors</legend>
          <div className="grid3">
            <label className="span3">
              Actors <small>(separate with commas)</small>
              <input value={f.actors} onChange={set('actors')} />
            </label>
            <label className="span3">
              Awards <small>(separate with commas)</small>
              <input value={f.awards} onChange={set('awards')} placeholder="Oscar: Best Picture, Golden Globe" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Her copy</legend>
          <div className="grid3">
            <label>
              Format
              <select value={f.format} onChange={set('format')}>
                <option value="">—</option>
                {FORMATS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Where it's kept
              <input value={f.location} onChange={set('location')} list="teah-locations" placeholder="Binder 2, TV stand 2…" />
              <datalist id="teah-locations">
                {locations.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </label>
            <label>
              Edition
              <input value={f.edition} onChange={set('edition')} placeholder="Director's Cut" />
            </label>
            <label>
              Barcode / UPC
              <input value={f.barcode} onChange={set('barcode')} inputMode="numeric" />
            </label>
            <label className="span2">
              Notes
              <input value={f.notes} onChange={set('notes')} placeholder="Disc 2 scratched, signed copy, lent to Mom…" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>About it</legend>
          <div className="grid3">
            <label>
              Rating
              <input value={f.rating} onChange={set('rating')} placeholder="PG" />
            </label>
            <label>
              Runtime (minutes)
              <input value={f.runtime} onChange={set('runtime')} inputMode="numeric" />
            </label>
            <label>
              Poster image
              <input type="file" accept="image/*" onChange={(e) => setPosterFile(e.target.files?.[0] ?? null)} />
            </label>
            <label className="span3">
              Synopsis
              <textarea value={f.synopsis} onChange={set('synopsis')} rows={3} />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Digital copy</legend>
          <label>
            <span>Video file <small>(MP4 with H.264/AAC plays everywhere)</small></span>
            <input type="file" accept="video/*,.mkv,.m4v" onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)} />
            {movie?.videoKey && !videoFile ? (
              <span className="check">
                <input type="checkbox" checked={removeVideo} onChange={(e) => setRemoveVideo(e.target.checked)} />
                Remove the current digital copy
              </span>
            ) : null}
          </label>
        </fieldset>

        {error ? <p className="error">{error}</p> : null}
        <div className="editor-actions">
          {progress ? <span className="muted">{progress}</span> : null}
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            {saved.length ? 'Done' : 'Cancel'}
          </button>
          {!movie ? (
            <button type="button" className="btn" onClick={() => save(true)} disabled={busy}>
              Save and add another
            </button>
          ) : null}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
