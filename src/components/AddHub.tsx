import { Modal } from './Modal';

export type AddMode = 'type' | 'import' | 'upload';

export function AddHub({ onClose, onPick }: { onClose: () => void; onPick: (m: AddMode) => void }) {
  const options: { mode: AddMode; icon: string; title: string; text: string }[] = [
    { mode: 'type', icon: '✍️', title: 'Type it in', text: 'Add one title with every detail: cast, awards, format, where the disc is kept, and an optional video file.' },
    { mode: 'import', icon: '📋', title: 'Import a list', text: 'Bring in many titles at once from a CSV file or rows pasted from Excel or Google Sheets.' },
    { mode: 'upload', icon: '⬆️', title: 'Upload digital files', text: 'Drop in a batch of video files. Each one is matched to its title, or becomes a new one.' },
  ];
  return (
    <Modal onClose={onClose} wide>
      <h2>Add to the vault</h2>
      <div className="hub">
        {options.map((o) => (
          <button key={o.mode} className="hub-card" onClick={() => onPick(o.mode)}>
            <span className="hub-icon">{o.icon}</span>
            <strong>{o.title}</strong>
            <span className="muted">{o.text}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
