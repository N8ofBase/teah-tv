import { useSignedUrl } from '../lib/media';
import type { Movie } from '../lib/client';

const hues = [330, 280, 210, 170, 30, 0];

export function Poster({ movie, className = '' }: { movie: Movie; className?: string }) {
  const url = useSignedUrl(movie.posterKey);
  if (url) return <img className={`poster ${className}`} src={url} alt={`${movie.title} poster`} loading="lazy" />;
  const hue = hues[movie.title.length % hues.length];
  return (
    <div
      className={`poster poster-fallback ${className}`}
      style={{ background: `linear-gradient(160deg, hsl(${hue} 70% 35%), hsl(${(hue + 50) % 360} 60% 15%))` }}
    >
      <span>{movie.title}</span>
      {movie.year ? <small>{movie.year}</small> : null}
    </div>
  );
}
