import { useState, useRef, useCallback } from 'react';

interface TextInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (text: string) => void;
  /** Titre adapté à l'usage (note, champ, liste…). */
  title?: string;
  subtitle?: string;
  placeholder?: string;
  /** Valeur pré-remplie, pour modifier un élément existant. */
  initialValue?: string;
  submitLabel?: string;
}

export function TextInputModal({
  isOpen,
  onClose,
  onSubmit,
  title = 'Ajouter du texte',
  subtitle,
  placeholder = 'Entrez votre texte…',
  initialValue = '',
  submitLabel = 'Ajouter',
}: TextInputModalProps) {
  const [text, setText] = useState(initialValue);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleRef = useCallback((node: HTMLTextAreaElement | null) => {
    (inputRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
    if (node && isOpen) {
      node.focus();
      // Curseur en fin de texte quand on modifie une valeur existante
      node.setSelectionRange(node.value.length, node.value.length);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (trimmed) {
      onSubmit(trimmed);
      setText('');
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
    if (e.key === 'Escape') handleClose();
  };

  const handleClose = () => {
    setText('');
    onClose();
  };

  return (
    <div className="modal-overlay text-modal-overlay" onClick={handleClose}>
      <div
        className="text-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="text-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-modal-header">
          <div className="text-modal-heading">
            <h3 id="text-modal-title">{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="text-modal-close" aria-label="Fermer" onClick={handleClose}>
            ✕
          </button>
        </div>
        <div className="text-modal-body">
          <textarea
            ref={handleRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label={title}
            className="text-input text-input--multiline text-modal-input"
            rows={3}
          />
        </div>
        <div className="text-modal-footer">
          <span className="text-modal-hint">Entrée valide · Maj+Entrée : à la ligne</span>
          <button onClick={handleClose} className="btn-secondary">
            Annuler
          </button>
          <button onClick={handleSubmit} className="btn-primary" disabled={!text.trim()}>
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
