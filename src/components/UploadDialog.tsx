import { useState } from 'react';
import { client, type Movie } from '../lib/client';
import { findMatch, parseFileName } from '../lib/csv';
import { removeFile, uploadFile } from '../lib/media';
import { Modal } from './Modal';

interface Props {
  existing: Movie[];
  onClose: () => void;
  onDone: () => void;
}

interface Row {
  file: File;
  title: string;
  year: string;
  attach: boolean; // attach to the matching title instead of creating a new one
  status: 'waiting' | 'uploading' | 'done' | 'error';
  pct: number;
  error?: string;
}

const VIDEO_RE = /\.(mp4|m4v|mov|webm|mkv|avi)$/i;
const gb = (bytes: number) => (bytes / 1024 ** 3).toFixed(bytes > 1024 ** 3 ? 1 : 2);

export function UploadDialog({ existing, onClose, onDone }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const addFiles = (files: FileList | File[]) => {
    const fresh = Array.from(files)
      .filter((f) => f.type.startsWith('video/') || VIDEO_RE.test(f.name))
      .map<Row>((file) => {
        const { title, year } = parseFileName(file.name);
        return { file, title, year: year ? String(year) : '', attach: true, status: 'waiting', pct: 0 };
      });
    setRows((r) => [...r, ...fresh]);
  };

  const patch = (i: number, p: Partial<Row>) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...p } : row)));
  const matchFor = (r: Row) => findMatch(existing, r.title, r.year ? Number(r.year) : null);

  async function run() {
    setBusy(true);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.status === 'done') continue;
      patch(i, { status: 'uploading', pct: 0, error: undefined });
      try {
        const key = await uploadFile('movies', r.file, (pct) => patch(i, { pct }));
        const match = r.attach ? matchFor(r) : undefined;
        const res = match
          ? await client.models.Movie.update({ id: match.id, videoKey: key })
          : await client.models.Movie.create({
              title: r.title.trim() || r.file.name,
              year: r.year ? Number(r.year) : null,
              mediaType: 'Movie',
              format: 'Digital',
              videoKey: key,
            });
        if (res.errors?.length) throw new Error(res.errors.map((e) => e.message).join('; '));
        if (match?.videoKey) await removeFile(match.videoKey);
        patch(i, { status: 'done', pct: 100 });
      } catch (e) {
        patch(i, { status: 'error', error: e instanceof Error ? e.message : String(e) });
      }
    }
    setBusy(false);
    onDone();
  }

  const pending = rows.filter((r) => r.status !== 'done').length;
  const total = rows.reduce((s, r) => s + r.file.size, 0);
  const nonMp4 = rows.some((r) => /\.(mkv|avi)$/i.test(r.file.name));

  return (
    <Modal onClose={busy ? () => undefined : onClose} wide>
      <h2>Upload digital movies</h2>
      <p className="muted">
        Drop in as many video files as you like. Each one is matched to a title already in the vault by its file name,
        or becomes a new title you can fill in later. Keep this window open until every upload finishes.
      </p>
      <label
        className={`dropzone ${dragging ? 'dropzone-on' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <input type="file" multiple accept="video/*,.mkv,.m4v,.avi" hidden onChange={(e) => e.target.files && addFiles(e.target.files)} disabled={busy} />
        <strong>Drop video files here</strong>
        <span className="muted">or click to choose them</span>
      </label>
      {nonMp4 ? (
        <p className="warn small">
          MKV and AVI files usually won't play in a web browser. Converting them to MP4 first (HandBrake, "Fast 1080p30")
          is best.
        </p>
      ) : null}

      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>File</th>
                <th>Title</th>
                <th>Year</th>
                <th>Goes to</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const match = matchFor(r);
                const locked = busy || r.status === 'done';
                return (
                  <tr key={i}>
                    <td className="file-cell" title={r.file.name}>
                      {r.file.name}
                      <br />
                      <span className="muted small">{gb(r.file.size)} GB</span>
                    </td>
                    <td>
                      <input value={r.title} onChange={(e) => patch(i, { title: e.target.value })} disabled={locked} />
                    </td>
                    <td>
                      <input className="year-input" value={r.year} onChange={(e) => patch(i, { year: e.target.value })} inputMode="numeric" disabled={locked} />
                    </td>
                    <td>
                      {match ? (
                        <label className="check">
                          <input type="checkbox" checked={r.attach} onChange={(e) => patch(i, { attach: e.target.checked })} disabled={locked} />
                          <span>
                            {r.attach ? 'Existing: ' : 'New title (not '}
                            <em>{match.title}</em>
                            {r.attach ? (match.videoKey ? ' (replaces its copy)' : '') : ')'}
                          </span>
                        </label>
                      ) : (
                        <span className="tag tag-new">new title</span>
                      )}
                    </td>
                    <td>
                      {r.status === 'waiting' ? (
                        <button className="link" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} disabled={busy}>
                          Remove
                        </button>
                      ) : r.status === 'uploading' ? (
                        <div className="progress">
                          <div style={{ width: `${r.pct}%` }} />
                          <span>{r.pct}%</span>
                        </div>
                      ) : r.status === 'done' ? (
                        <span className="tag tag-new">✓ done</span>
                      ) : (
                        <span className="error-inline" title={r.error}>
                          failed, retry
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="editor-actions">
        {rows.length ? <span className="muted">{rows.length} files · {gb(total)} GB</span> : null}
        <button className="btn" onClick={onClose} disabled={busy}>
          {rows.length && !pending ? 'Done' : 'Close'}
        </button>
        <button className="btn btn-primary" onClick={run} disabled={busy || !pending}>
          {busy ? 'Uploading…' : `Upload ${pending || ''}`}
        </button>
      </div>
    </Modal>
  );
}
