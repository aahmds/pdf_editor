import { useState } from 'react';

export interface WatermarkOptions {
  text: string;
  opacity: number;
  fontSize: number;
}

interface Props {
  onClose: () => void;
  onApply: (options: WatermarkOptions) => void;
}

export function WatermarkModal({ onClose, onApply }: Props) {
  const [text, setText] = useState('CONFIDENTIEL');
  const [opacity, setOpacity] = useState(0.3);
  const [fontSize, setFontSize] = useState(50);

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Ajouter un filigrane">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Ajouter un filigrane</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="modal-body">
          <label>
            Texte du filigrane:
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="input-field"
              placeholder="Ex: CONFIDENTIEL"
            />
          </label>
          <label>
            Opacité ({Math.round(opacity * 100)}%):
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
              className="input-range"
            />
          </label>
          <label>
            Taille de police:
            <input
              type="number"
              min={10}
              max={200}
              value={fontSize}
              onChange={(e) => setFontSize(parseInt(e.target.value) || 50)}
              className="input-field"
            />
          </label>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          <button
            className="btn-primary"
            onClick={() => onApply({ text, opacity, fontSize })}
            disabled={!text.trim()}
          >
            Appliquer
          </button>
        </div>
      </div>
    </div>
  );
}
