import { Icon } from './icons';
import { MenuBar, type MenuGroup } from './MenuBar';

interface TopBarProps {
  hasFile: boolean;
  fileName: string | null;
  numPages: number;
  annotationCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenPalette: () => void;
  documentMenu: MenuGroup[];
  darkMode: boolean;
  onDownload: () => void;
  isSaving: boolean;
}

export function TopBar({
  hasFile,
  fileName,
  numPages,
  annotationCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenPalette,
  documentMenu,
  darkMode,
  onDownload,
  isSaving,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <span className="topbar-logo">
          <Icon name="file" size={16} strokeWidth={2} />
        </span>
        <span className="topbar-brand-name">PDF Editor</span>
      </div>

      {hasFile && (
        <>
          <div className="topbar-divider" />
          <div className="topbar-file">
            <span className="topbar-file-name" title={fileName ?? undefined}>{fileName ?? 'document.pdf'}</span>
            <span className="topbar-file-meta">
              {numPages} page{numPages > 1 ? 's' : ''} · {annotationCount} annotation{annotationCount > 1 ? 's' : ''}
            </span>
          </div>
          <div className="topbar-history">
            <button type="button" className="icon-btn" onClick={onUndo} disabled={!canUndo} aria-label="Annuler" title="Annuler (⌘Z)">
              <Icon name="undo" size={18} strokeWidth={2} />
            </button>
            <button type="button" className="icon-btn" onClick={onRedo} disabled={!canRedo} aria-label="Rétablir" title="Rétablir (⌘⇧Z)">
              <Icon name="redo" size={18} strokeWidth={2} />
            </button>
          </div>
        </>
      )}

      <div className="topbar-spacer" />

      <button type="button" className="topbar-palette-btn" onClick={onOpenPalette} disabled={!hasFile}>
        <Icon name="search" size={16} strokeWidth={2} />
        <span>Rechercher ou lancer un outil…</span>
        <kbd>⌘K</kbd>
      </button>

      <div className="topbar-docmenu">
        <MenuBar menus={documentMenu} darkMode={darkMode} />
      </div>

      <button type="button" className="topbar-download-btn" onClick={onDownload} disabled={!hasFile || isSaving}>
        <Icon name="download" size={16} strokeWidth={2} />
        <span>{isSaving ? 'Préparation…' : 'Télécharger le PDF'}</span>
      </button>
    </header>
  );
}
