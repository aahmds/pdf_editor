import { useEffect, useRef, useState } from 'react';
import type { FontFamily } from '../types';
import { cssFontFamily, TEXT_LINE_HEIGHT, TEXT_PAD_X, TEXT_PAD_Y } from '../utils/fonts';

export interface InlineTextStyle {
  fontFamily: FontFamily;
  fontSize: number;
  fontColor: string;
  bold: boolean;
}

export interface InlineTextResult extends InlineTextStyle {
  content: string;
  /** Taille du cadre de texte, en unités PDF (non zoomées). */
  width: number;
  height: number;
}

interface InlineTextEditorProps {
  /** Position du coin haut-gauche, en unités PDF. */
  x: number;
  y: number;
  scale: number;
  initialContent: string;
  initialStyle: InlineTextStyle;
  /** Barre de mise en forme (police, taille, gras, couleur). */
  showFormatting: boolean;
  placeholder: string;
  onCommit: (result: InlineTextResult) => void;
  onCancel: () => void;
}

const FONT_FAMILIES: { value: FontFamily; label: string }[] = [
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'TimesRoman', label: 'Times' },
  { value: 'Courier', label: 'Courier' },
];
const FONT_SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];

/**
 * Saisie de texte directement sur la page, à l'endroit cliqué : on tape
 * dans la police, la taille et la couleur réelles (rendu fidèle au PDF).
 * Entrée valide, Maj+Entrée ajoute une ligne, Échap annule ; cliquer
 * ailleurs valide (ou annule si le texte est vide).
 */
export function InlineTextEditor({
  x,
  y,
  scale,
  initialContent,
  initialStyle,
  showFormatting,
  placeholder,
  onCommit,
  onCancel,
}: InlineTextEditorProps) {
  const [content, setContent] = useState(initialContent);
  const [style, setStyle] = useState<InlineTextStyle>(initialStyle);
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Évite une double validation (Entrée puis perte de focus au démontage)
  const doneRef = useRef(false);

  function finish(commit: boolean) {
    if (doneRef.current) return;
    doneRef.current = true;
    const text = content.replace(/\s+$/, '');
    if (!commit || text.trim() === '') {
      onCancel();
      return;
    }
    const rect = boxRef.current?.getBoundingClientRect();
    onCommit({
      ...style,
      content: text,
      width: rect && rect.width > 0 ? rect.width / scale : 200,
      height: rect && rect.height > 0 ? rect.height / scale : style.fontSize * TEXT_LINE_HEIGHT,
    });
  }

  // Texte existant rouvert : curseur en fin de texte, pas au début
  useEffect(() => {
    const el = inputRef.current;
    if (el) el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  const update = (patch: Partial<InlineTextStyle>) => {
    setStyle((s) => ({ ...s, ...patch }));
    // On continue à taper sans recliquer dans le cadre
    inputRef.current?.focus();
  };

  // Les boutons de la barre ne prennent pas le focus (Safari ne le leur
  // donne jamais) : la saisie reste active pendant la mise en forme.
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  const textStyle: React.CSSProperties = {
    fontFamily: cssFontFamily(style.fontFamily),
    fontSize: style.fontSize * scale,
    fontWeight: style.bold ? 700 : 400,
    color: style.fontColor,
    lineHeight: TEXT_LINE_HEIGHT,
    padding: `${TEXT_PAD_Y * scale}px ${TEXT_PAD_X * scale}px`,
    whiteSpace: 'pre',
  };

  return (
    <div
      ref={rootRef}
      className="inline-text-editor"
      style={{ left: x * scale, top: y * scale }}
      // Les clics dans l'éditeur ne doivent pas atteindre la page (qui
      // créerait un nouveau texte ou désélectionnerait)
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onBlur={() => {
        // Focus parti hors de l'éditeur et de sa barre → valider. Vérifié
        // au tour suivant sur l'élément actif : l'ouverture du sélecteur de
        // couleur natif ou un changement de fenêtre ne valident pas.
        setTimeout(() => {
          if (!rootRef.current?.contains(document.activeElement)) finish(true);
        }, 0);
      }}
    >
      <div className="inline-text-toolbar" role="toolbar" aria-label="Mise en forme du texte">
        {showFormatting && (
          <>
            <select
              className="inline-text-select"
              value={style.fontFamily}
              onChange={(e) => update({ fontFamily: e.target.value as FontFamily })}
              aria-label="Police"
            >
              {FONT_FAMILIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
            <select
              className="inline-text-select"
              value={style.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) })}
              aria-label="Taille"
            >
              {FONT_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button
              type="button"
              className={`inline-text-tbtn${style.bold ? ' inline-text-tbtn--on' : ''}`}
              aria-label="Gras"
              aria-pressed={style.bold}
              onMouseDown={keepFocus}
              onClick={() => update({ bold: !style.bold })}
            >
              <strong>B</strong>
            </button>
            <label className="inline-text-color" title="Couleur du texte">
              <span className="inline-text-swatch" style={{ background: style.fontColor }} />
              <input
                type="color"
                value={style.fontColor}
                onChange={(e) => update({ fontColor: e.target.value })}
                aria-label="Couleur du texte"
              />
            </label>
            <span className="inline-text-sep" />
          </>
        )}
        <button type="button" className="inline-text-ok" onMouseDown={keepFocus} onClick={() => finish(true)}>
          Valider ↵
        </button>
        <button
          type="button"
          className="inline-text-tbtn"
          aria-label="Annuler"
          onMouseDown={keepFocus}
          onClick={() => finish(false)}
        >
          ✕
        </button>
      </div>

      {/* Champ auto-dimensionné : le calque invisible donne sa taille à la
          grille, le textarea se superpose exactement par-dessus */}
      <div ref={boxRef} className="inline-text-box">
        <div className="inline-text-mirror" style={textStyle} aria-hidden="true">
          {(content || placeholder) + '​'}
        </div>
        <textarea
          ref={inputRef}
          className="inline-text-input"
          style={textStyle}
          value={content}
          placeholder={placeholder}
          autoFocus
          rows={1}
          spellCheck
          aria-label={placeholder}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              finish(true);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              finish(false);
            }
          }}
        />
      </div>
      <div className="inline-text-hint">Entrée pour valider · Maj+Entrée : nouvelle ligne · Échap pour annuler</div>
    </div>
  );
}
