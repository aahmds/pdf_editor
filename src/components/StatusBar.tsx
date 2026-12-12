import { useState } from 'react';
import { Icon } from './icons';

interface StatusBarProps {
  currentPage: number; // 0-indexed
  numPages: number;
  scale: number;
  onPageChange: (page: number) => void;
  onScaleChange: (scale: number) => void;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;

export function StatusBar({ currentPage, numPages, scale, onPageChange, onScaleChange }: StatusBarProps) {
  // Valeur saisie dans le champ page ; null = afficher la page courante
  const [draft, setDraft] = useState<string | null>(null);

  function commitDraft() {
    if (draft !== null) {
      const parsed = parseInt(draft, 10);
      if (!isNaN(parsed) && parsed >= 1 && parsed <= numPages) {
        onPageChange(parsed - 1);
      }
    }
    setDraft(null);
  }

  return (
    <footer className="statusbar">
      <div className="statusbar-group">
        <button
          type="button"
          className="statusbar-btn"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 0}
          aria-label="Page précédente"
        >
          <Icon name="chevronLeft" size={16} strokeWidth={2} />
        </button>
        <input
          className="statusbar-page-input"
          type="number"
          min={1}
          max={numPages}
          value={draft ?? currentPage + 1}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            else if (e.key === 'Escape') setDraft(null);
          }}
          aria-label="Aller à la page"
        />
        <span className="statusbar-text">/ {numPages}</span>
        <button
          type="button"
          className="statusbar-btn"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= numPages - 1}
          aria-label="Page suivante"
        >
          <Icon name="chevronRight" size={16} strokeWidth={2} />
        </button>
      </div>

      <div className="statusbar-group">
        <button
          type="button"
          className="statusbar-btn"
          onClick={() => onScaleChange(Math.max(MIN_SCALE, scale - 0.25))}
          disabled={scale <= MIN_SCALE}
          aria-label="Dézoomer"
        >
          <Icon name="minus" size={16} strokeWidth={2} />
        </button>
        <span className="statusbar-text statusbar-zoom">{Math.round(scale * 100)} %</span>
        <button
          type="button"
          className="statusbar-btn"
          onClick={() => onScaleChange(Math.min(MAX_SCALE, scale + 0.25))}
          disabled={scale >= MAX_SCALE}
          aria-label="Zoomer"
        >
          <Icon name="plus" size={16} strokeWidth={2} />
        </button>
        <button type="button" className="statusbar-link" onClick={() => onScaleChange(1)}>
          Taille réelle
        </button>
      </div>

      <div className="statusbar-spacer" />

      <span className="statusbar-privacy">
        <Icon name="lock" size={14} strokeWidth={2} />
        Traitement 100 % local — rien n'est envoyé
      </span>
      <span className="statusbar-version" title="Version de l'application">v{__APP_VERSION__}</span>
    </footer>
  );
}
