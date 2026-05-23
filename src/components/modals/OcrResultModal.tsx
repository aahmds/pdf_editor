interface Props {
  text: string | null;
  onClose: () => void;
}

export function OcrResultModal({ text, onClose }: Props) {
  const isOpen = text !== null;
  return (
    <div className={`modal ${isOpen ? 'modal-open' : ''}`} role="dialog" aria-modal="true" aria-label="Résultat OCR">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Résultat OCR</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="modal-body">
          <textarea readOnly value={text ?? ''} className="textarea-field" rows={10} />
        </div>
        <div className="modal-footer">
          <button
            className="btn-primary"
            onClick={() => {
              if (text) navigator.clipboard.writeText(text);
            }}
          >
            Copier
          </button>
          <button className="btn-secondary" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}
