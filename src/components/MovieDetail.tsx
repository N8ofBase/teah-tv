import { cleanList, type Movie } from '../lib/client';
import { Modal } from './Modal';
import { Poster } from './Poster';

interface Props {
  movie: Movie;
  onClose: () => void;
  onPlay: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFavorite: () => void;
  onSearch: (field: 'director' | 'actor' | 'genre' | 'studio' | 'award' | 'location', value: string) => void;
}

export function MovieDetail({ movie, onClose, onPlay, onEdit, onDelete, onToggleFavorite, onSearch }: Props) {
  const chip = (field: Parameters<Props['onSearch']>[0], v: string) => (
    <button key={v} className="chip" onClick={() => onSearch(field, v)}>
      {v}
    </button>
  );
  const genres = cleanList(movie.genres);
  const actors = cleanList(movie.actors);
  const awards = cleanList(movie.awards);
  return (
    <Modal onClose={onClose} wide>
      <div className="detail">
        <Poster movie={movie} className="detail-poster" />
        <div className="detail-body">
          <h2>
            {movie.title} {movie.year ? <span className="muted">({movie.year})</span> : null}
          </h2>
          <p className="muted">
            {[movie.mediaType && movie.mediaType !== 'Movie' ? movie.mediaType : null, movie.rating, movie.runtimeMinutes ? `${movie.runtimeMinutes} min` : null, movie.format, movie.edition]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="detail-actions">
            {movie.videoKey ? (
              <button className="btn btn-primary" onClick={onPlay}>
                ▶ Play
              </button>
            ) : (
              <span className="muted small">No digital copy yet. Add one with Edit.</span>
            )}
            <button className="btn" onClick={onToggleFavorite}>
              {movie.favorite ? '♥ Favorite' : '♡ Favorite'}
            </button>
            <button className="btn" onClick={onEdit}>
              Edit
            </button>
            <button className="btn btn-danger" onClick={onDelete}>
              Delete
            </button>
          </div>
          {movie.synopsis ? <p className="synopsis">{movie.synopsis}</p> : null}
          <dl>
            {movie.location ? (
              <>
                <dt>Kept in</dt>
                <dd>{chip('location', movie.location)}</dd>
              </>
            ) : null}
            {movie.director ? (
              <>
                <dt>Director</dt>
                <dd>{chip('director', movie.director)}</dd>
              </>
            ) : null}
            {movie.studio ? (
              <>
                <dt>Studio</dt>
                <dd>{chip('studio', movie.studio)}</dd>
              </>
            ) : null}
            {genres.length ? (
              <>
                <dt>Genres</dt>
                <dd>{genres.map((g) => chip('genre', g))}</dd>
              </>
            ) : null}
            {actors.length ? (
              <>
                <dt>Starring</dt>
                <dd>{actors.map((a) => chip('actor', a))}</dd>
              </>
            ) : null}
            {awards.length ? (
              <>
                <dt>Awards</dt>
                <dd>{awards.map((a) => chip('award', a))}</dd>
              </>
            ) : null}
          </dl>
          {movie.notes ? <p className="notes">📝 {movie.notes}</p> : null}
          {movie.barcode ? <p className="muted small">UPC {movie.barcode}</p> : null}
          {movie.lastWatchedAt ? (
            <p className="muted small">Last watched {new Date(movie.lastWatchedAt).toLocaleDateString()}</p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
