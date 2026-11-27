import type { Movie } from '../lib/client';
import { Poster } from './Poster';

export function MovieCard({ movie, onOpen }: { movie: Movie; onOpen: () => void }) {
  return (
    <button className="card" onClick={onOpen} title={movie.title}>
      <div className="card-art">
        <Poster movie={movie} />
        {movie.videoKey ? <span className="badge play-badge">▶ Watch</span> : null}
        {movie.favorite ? <span className="badge fav-badge">♥</span> : null}
      </div>
      <div className="card-meta">
        <strong>{movie.title}</strong>
        <span>
          {[movie.year, movie.director].filter(Boolean).join(' · ')}
        </span>
        {movie.location ? <span className="card-loc">📍 {movie.location}</span> : null}
      </div>
    </button>
  );
}
