import { useEffect, useState } from 'react';
import type { Movie } from '../lib/client';
import { signedUrl } from '../lib/media';

const resumeKey = (id: string) => `teahtv:resume:${id}`;

export function Player({ movie, onClose }: { movie: Movie; onClose: () => void }) {
  const [src, setSrc] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    // Long-lived link so a full feature film doesn't expire mid-watch.
    if (movie.videoKey) signedUrl(movie.videoKey, 6 * 3600).then(setSrc).catch((e) => setError(String(e)));
  }, [movie.videoKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const read = (): number => {
    try {
      return Number(localStorage.getItem(resumeKey(movie.id))) || 0;
    } catch {
      return 0;
    }
  };
  const save = (t: number) => {
    try {
      localStorage.setItem(resumeKey(movie.id), String(Math.floor(t)));
    } catch {
      /* private mode */
    }
  };

  return (
    <div className="player">
      <div className="player-bar">
        <strong>{movie.title}</strong>
        <button className="btn" onClick={onClose}>
          ✕ Close
        </button>
      </div>
      {error ? <p className="error">Could not load the movie: {error}</p> : null}
      {src ? (
        <video
          src={src}
          controls
          autoPlay
          playsInline
          onLoadedMetadata={(e) => {
            const t = read();
            if (t > 30 && t < e.currentTarget.duration - 60) e.currentTarget.currentTime = t;
          }}
          onTimeUpdate={(e) => save(e.currentTarget.currentTime)}
          onEnded={() => save(0)}
        />
      ) : !error ? (
        <p className="muted center">Loading…</p>
      ) : null}
    </div>
  );
}
