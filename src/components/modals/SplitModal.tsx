import { useState } from 'react';

interface Props {
  numPages: number;
  onClose: () => void;
  onSplit: (range: { start: number; end: number }) => void;
}

export function SplitModal({ numPages, onClose, onSplit }: Props) {
  const [range, setRange] = useState(() => ({ start: 1, end: Math.max(1, numPages) }));

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Diviser le PDF">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Diviser le PDF</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="modal-body">
          <label>
            Page de départ (1-{numPages}):
            <input
              type="number"
              min={1}
              max={numPages}
              value={range.start}
              onChange={(e) => setRange({ ...range, start: parseInt(e.target.value) || 1 })}
              className="input-field"
            />
          </label>
          <label>
            Page de fin (1-{numPages}):
            <input
              type="number"
              min={1}
              max={numPages}
              value={range.end}
              onChange={(e) => setRange({ ...range, end: parseInt(e.target.value) || 1 })}
              className="input-field"
            />
          </label>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          <button
            className="btn-primary"
            onClick={() => onSplit(range)}
            disabled={range.start > range.end}
          >
            Diviser
          </button>
        </div>
      </div>
    </div>
  );
}
