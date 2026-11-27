import { useState } from 'react';
import { client, type MovieInput } from '../lib/client';
import { CSV_TEMPLATE, csvToMovies } from '../lib/csv';
import { Modal } from './Modal';

export function ImportDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [parsed, setParsed] = useState<{ movies: MovieInput[]; unknownColumns: string[] }>();
  const [status, setStatus] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function readFile(file: File) {
    setParsed(csvToMovies(await file.text()));
  }

  async function run() {
    if (!parsed) return;
    setBusy(true);
    let ok = 0;
    let failed = 0;
    for (const m of parsed.movies) {
      const res = await client.models.Movie.create(m);
      if (res.errors?.length) failed++;
      else ok++;
      setStatus(`Imported ${ok} of ${parsed.movies.length}${failed ? `, ${failed} failed` : ''}`);
    }
    setBusy(false);
    onDone();
  }

  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`;

  return (
    <Modal onClose={busy ? () => undefined : onClose}>
      <h2>Import from a spreadsheet</h2>
      <p className="muted">
        Save your list as CSV with a header row. Recognized columns: title, director, year, genres, studio,
        actors, awards, rating, runtime, format, location (where the physical copy is kept), synopsis. Separate several genres, actors or awards with a
        semicolon.
      </p>
      <p>
        <a href={templateHref} download="teah-tv-template.csv">
          Download a sample CSV
        </a>
      </p>
      <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
      {parsed ? (
        <div className="import-summary">
          <p>
            Found <strong>{parsed.movies.length}</strong> movies.
            {parsed.unknownColumns.length ? ` Skipping columns: ${parsed.unknownColumns.join(', ')}.` : ''}
          </p>
          <ul>
            {parsed.movies.slice(0, 5).map((m, i) => (
              <li key={i}>
                {m.title} {m.year ? `(${m.year})` : ''}
              </li>
            ))}
            {parsed.movies.length > 5 ? <li>…</li> : null}
          </ul>
        </div>
      ) : null}
      {status ? <p>{status}</p> : null}
      <div className="editor-actions">
        <button className="btn" onClick={onClose} disabled={busy}>
          {status && !busy ? 'Done' : 'Cancel'}
        </button>
        <button className="btn btn-primary" onClick={run} disabled={busy || !parsed?.movies.length || !!status}>
          {busy ? 'Importing…' : 'Import'}
        </button>
      </div>
    </Modal>
  );
}
