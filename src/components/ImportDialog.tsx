import { useMemo, useState } from 'react';
import { client, type Movie } from '../lib/client';
import { CSV_TEMPLATE, filledFields, findMatch, tableToMovies } from '../lib/csv';
import { Modal } from './Modal';

interface Props {
  existing: Movie[];
  onClose: () => void;
  onDone: () => void;
}

type DupMode = 'update' | 'skip' | 'add';

export function ImportDialog({ existing, onClose, onDone }: Props) {
  const [text, setText] = useState('');
  const [dupMode, setDupMode] = useState<DupMode>('update');
  const [status, setStatus] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);

  const parsed = useMemo(() => (text.trim() ? tableToMovies(text) : undefined), [text]);
  const rows = useMemo(
    () => (parsed?.movies ?? []).map((m) => ({ m, match: findMatch(existing, m.title, m.year) })),
    [parsed, existing],
  );
  const dupCount = rows.filter((r) => r.match).length;

  async function readFile(file: File) {
    setFinished(false);
    setStatus(undefined);
    setText(await file.text());
  }

  async function run() {
    setBusy(true);
    let added = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;
    for (const { m, match } of rows) {
      let res: { errors?: unknown[] } | undefined;
      if (match && dupMode === 'skip') skipped++;
      else if (match && dupMode === 'update') {
        res = await client.models.Movie.update({ id: match.id, ...filledFields(m) });
        if (!res.errors?.length) updated++;
      } else {
        res = await client.models.Movie.create(m);
        if (!res.errors?.length) added++;
      }
      if (res?.errors?.length) failed++;
      setStatus(
        `Added ${added}, updated ${updated}${skipped ? `, skipped ${skipped}` : ''}${failed ? `, ${failed} failed` : ''} of ${rows.length}`,
      );
    }
    setBusy(false);
    setFinished(true);
    onDone();
  }

  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`;

  return (
    <Modal onClose={busy ? () => undefined : onClose} wide>
      <h2>Import a list</h2>
      <p className="muted">
        Choose a CSV file, or copy rows straight out of Excel or Google Sheets (with the header row) and paste them
        below. Columns can be in any order: title, type, year, director, genres, studio, actors, awards, rating,
        runtime, format, edition, location, barcode, favorite, notes, synopsis. Put several genres, actors or awards in
        one cell separated by semicolons.{' '}
        <a href={templateHref} download="teah-tv-template.csv">
          Download a sample sheet
        </a>
      </p>
      <div className="import-inputs">
        <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
        <textarea
          rows={5}
          placeholder="…or paste spreadsheet rows here"
          value={text}
          onChange={(e) => {
            setFinished(false);
            setStatus(undefined);
            setText(e.target.value);
          }}
        />
      </div>

      {parsed ? (
        <div className="import-summary">
          <p>
            Found <strong>{rows.length}</strong> titles
            {dupCount ? (
              <>
                , <strong>{dupCount}</strong> already in the vault
              </>
            ) : null}
            .{parsed.unknownColumns.length ? ` Ignoring columns: ${parsed.unknownColumns.join(', ')}.` : ''}
          </p>
          {dupCount ? (
            <div className="radio-row">
              <span className="muted">For titles already in the vault:</span>
              <label>
                <input type="radio" checked={dupMode === 'update'} onChange={() => setDupMode('update')} /> Update their details
              </label>
              <label>
                <input type="radio" checked={dupMode === 'skip'} onChange={() => setDupMode('skip')} /> Skip them
              </label>
              <label>
                <input type="radio" checked={dupMode === 'add'} onChange={() => setDupMode('add')} /> Add as another copy
              </label>
            </div>
          ) : null}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th></th>
                  <th>Title</th>
                  <th>Year</th>
                  <th>Director</th>
                  <th>Genres</th>
                  <th>Format</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 200).map(({ m, match }, i) => (
                  <tr key={i}>
                    <td>
                      {match ? (
                        <span className="tag tag-dup">{dupMode === 'update' ? 'update' : dupMode === 'skip' ? 'skip' : 'new copy'}</span>
                      ) : (
                        <span className="tag tag-new">new</span>
                      )}
                    </td>
                    <td>{m.title}</td>
                    <td>{m.year ?? ''}</td>
                    <td>{m.director ?? ''}</td>
                    <td>{(m.genres ?? []).join(', ')}</td>
                    <td>{m.format ?? ''}</td>
                    <td>{m.location ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 200 ? <p className="muted small">…and {rows.length - 200} more</p> : null}
          </div>
        </div>
      ) : null}
      {status ? <p>{status}</p> : null}
      <div className="editor-actions">
        <button className="btn" onClick={onClose} disabled={busy}>
          {finished ? 'Done' : 'Cancel'}
        </button>
        <button className="btn btn-primary" onClick={run} disabled={busy || !rows.length || finished}>
          {busy ? 'Importing…' : `Import ${rows.length || ''}`}
        </button>
      </div>
    </Modal>
  );
}
