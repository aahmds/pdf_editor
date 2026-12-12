import { useState } from 'react';
import { Icon } from './icons';

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  run: () => void;
}

interface CommandPaletteProps {
  commands: PaletteCommand[];
  onClose: () => void;
  /** Lance la recherche de texte dans le document avec la saisie courante. */
  onSearchText: (query: string) => void;
}

function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Palette ⌘K : un champ unique pour lancer n'importe quelle commande
 * (outils, opérations sur le document, affichage) ou chercher du texte.
 * Monté seulement quand elle est ouverte : son état repart de zéro à
 * chaque ouverture.
 */
export function CommandPalette({ commands, onClose, onSearchText }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const q = normalize(query.trim());
  const matches = q
    ? commands.filter((c) => normalize(`${c.group} ${c.label}`).includes(q))
    : commands;

  // Première entrée : chercher la saisie dans le texte du PDF
  const entries: PaletteCommand[] = [
    ...(query.trim()
      ? [{
          id: '__search',
          label: `Chercher « ${query.trim()} » dans le document`,
          group: 'Recherche',
          run: () => onSearchText(query.trim()),
        }]
      : []),
    ...matches,
  ];
  const activeIndex = Math.min(active, Math.max(0, entries.length - 1));

  function runEntry(entry: PaletteCommand | undefined) {
    if (!entry) return;
    onClose();
    entry.run();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(Math.min(activeIndex + 1, entries.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runEntry(entries[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }

  return (
    <div className="palette-overlay" onMouseDown={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Palette de commandes"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="palette-input-row">
          <Icon name="search" size={18} strokeWidth={2} />
          <input
            className="palette-input"
            autoFocus
            placeholder="Rechercher ou lancer un outil…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={handleKeyDown}
            aria-label="Commande"
          />
          <kbd>Échap</kbd>
        </div>
        <ul className="palette-list" role="listbox" aria-label="Commandes">
          {entries.length === 0 && <li className="palette-empty">Aucune commande</li>}
          {entries.map((entry, i) => (
            <li key={entry.id} role="option" aria-selected={i === activeIndex}>
              <button
                type="button"
                className={`palette-item${i === activeIndex ? ' palette-item--active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => runEntry(entry)}
              >
                <span className="palette-item-group">{entry.group}</span>
                <span className="palette-item-label">{entry.label}</span>
                {entry.shortcut && <kbd>{entry.shortcut}</kbd>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
