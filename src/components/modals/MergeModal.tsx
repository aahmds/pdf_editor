import { useState } from 'react';
import { ACCEPTED_EXTENSIONS, isPdfFile } from '../../utils/fileConverter';

interface Props {
  isProcessing: boolean;
  onClose: () => void;
  onMerge: (files: File[]) => void;
}

// Only ever rendered while open (parent gates with conditional render), so the
// initial useState gives us a fresh state per open — no reset effect needed.
export function MergeModal({ isProcessing, onClose, onMerge }: Props) {
  const [files, setFiles] = useState<File[]>([]);

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Fusionner des fichiers">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Fusionner des fichiers</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="modal-body">
          <p>Sélectionnez les fichiers PDF, images (PNG, JPG, WEBP) ou documents (TXT, DOCX) à fusionner ensemble.</p>
          <input
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS}
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            className="file-input"
            disabled={isProcessing}
          />
          {files.length > 0 && (
            <div className="file-list">
              {files.map((f) => (
                <div key={f.name} className="file-item">
                  <span className="file-item-icon">
                    {isPdfFile(f) ? '📄' : f.type.startsWith('image/') ? '🖼️' : '📝'}
                  </span>
                  {f.name}
                  <span className="file-item-size">({(f.size / 1024).toFixed(0)} Ko)</span>
                </div>
              ))}
            </div>
          )}
          {isProcessing && (
            <div className="converting-indicator">
              <span className="loading-spinner" /> Conversion et fusion en cours...
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose} disabled={isProcessing}>Annuler</button>
          <button
            className="btn-primary"
            onClick={() => onMerge(files)}
            disabled={files.length === 0 || isProcessing}
          >
            {isProcessing ? 'Conversion...' : 'Fusionner'}
          </button>
        </div>
      </div>
    </div>
  );
}
