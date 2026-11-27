import { useState, type FormEvent } from 'react';
import { cleanList, type Movie, type MovieInput } from '../lib/client';
import { removeFile, uploadFile } from '../lib/media';
import { Modal } from './Modal';

interface Props {
  movie?: Movie;
  onClose: () => void;
  onSave: (input: MovieInput) => Promise<void>;
  locations?: string[];
}

const join = (l: (string | null)[] | null | undefined) => cleanList(l).join(', ');
const split = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
const toInt = (s: string) => {
  const n = parseInt(s, 10);
  return Number.isNaN(n) ? null : n;
};

export function MovieEditor({ movie, onClose, onSave, locations = [] }: Props) {
  const [f, setF] = useState({
    title: movie?.title ?? '',
    director: movie?.director ?? '',
    year: movie?.year ? String(movie.year) : '',
    genres: join(movie?.genres),
    studio: movie?.studio ?? '',
    actors: join(movie?.actors),
    awards: join(movie?.awards),
    rating: movie?.rating ?? '',
    runtime: movie?.runtimeMinutes ? String(movie.runtimeMinutes) : '',
    format: movie?.format ?? '',
    location: movie?.location ?? '',
    synopsis: movie?.synopsis ?? '',
  });
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [removeVideo, setRemoveVideo] = useState(false);
  const [progress, setProgress] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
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
        const key = await uploadFile('movies', videoFile, (p) => setProgress(`Uploading movie… ${p}%`));
        await removeFile(videoKey);
        videoKey = key;
      } else if (removeVideo) {
        await removeFile(videoKey);
        videoKey = null;
      }
      setProgress('Saving…');
      await onSave({
        title: f.title.trim(),
        director: f.director.trim() || null,
        year: toInt(f.year),
        genres: split(f.genres),
        studio: f.studio.trim() || null,
        actors: split(f.actors),
        awards: split(f.awards),
        rating: f.rating.trim() || null,
        runtimeMinutes: toInt(f.runtime),
        format: f.format.trim() || null,
        location: f.location.trim() || null,
        synopsis: f.synopsis.trim() || null,
        posterKey,
        videoKey,
        favorite: movie?.favorite ?? false,
        lastWatchedAt: movie?.lastWatchedAt ?? null,
      });
      // The parent opens the saved movie, which replaces this dialog.
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
      setProgress(undefined);
    }
  }

  return (
    <Modal onClose={busy ? () => undefined : onClose} wide>
      <form className="editor" onSubmit={submit}>
        <h2>{movie ? 'Edit movie' : 'Add a movie'}</h2>
        <div className="grid2">
          <label className="span2">
            Title *
            <input value={f.title} onChange={set('title')} autoFocus required />
          </label>
          <label>
            Director
            <input value={f.director} onChange={set('director')} />
          </label>
          <label>
            Year
            <input value={f.year} onChange={set('year')} inputMode="numeric" placeholder="1994" />
          </label>
          <label>
            Studio
            <input value={f.studio} onChange={set('studio')} />
          </label>
          <label>
            Genres <small>(comma separated)</small>
            <input value={f.genres} onChange={set('genres')} placeholder="Comedy, Family" />
          </label>
          <label className="span2">
            Actors <small>(comma separated)</small>
            <input value={f.actors} onChange={set('actors')} />
          </label>
          <label className="span2">
            Awards <small>(comma separated)</small>
            <input value={f.awards} onChange={set('awards')} placeholder="Oscar: Best Picture, Golden Globe" />
          </label>
          <label>
            Rating
            <input value={f.rating} onChange={set('rating')} placeholder="PG" />
          </label>
          <label>
            Runtime (min)
            <input value={f.runtime} onChange={set('runtime')} inputMode="numeric" />
          </label>
          <label>
            Format
            <select value={f.format} onChange={set('format')}>
              <option value="">—</option>
              <option>Digital</option>
              <option>4K UHD</option>
              <option>Blu-ray</option>
              <option>DVD</option>
              <option>VHS</option>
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
            Poster image
            <input type="file" accept="image/*" onChange={(e) => setPosterFile(e.target.files?.[0] ?? null)} />
          </label>
          <label className="span2">
            Synopsis
            <textarea value={f.synopsis} onChange={set('synopsis')} rows={3} />
          </label>
          <label className="span2">
            Digital movie file <small>(MP4 with H.264/AAC plays everywhere)</small>
            <input
              type="file"
              accept="video/*,.mkv,.m4v"
              onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
            />
            {movie?.videoKey && !videoFile ? (
              <span className="check">
                <input type="checkbox" checked={removeVideo} onChange={(e) => setRemoveVideo(e.target.checked)} />
                Remove the current digital copy
              </span>
            ) : null}
          </label>
        </div>
        {error ? <p className="error">{error}</p> : null}
        <div className="editor-actions">
          {progress ? <span className="muted">{progress}</span> : null}
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
