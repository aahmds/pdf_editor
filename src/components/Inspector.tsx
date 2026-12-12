import type { ReactNode } from 'react';
import type { Annotation, FontFamily, StampType, Tool } from '../types';
import { findTool } from './toolGroups';

const TYPE_LABELS: Record<Annotation['type'], string> = {
  'text': 'Texte',
  'signature': 'Signature',
  'checkbox': 'Coche',
  'drawing': 'Dessin',
  'redact': 'Caviardage',
  'form-text': 'Champ texte',
  'form-checkbox': 'Case à cocher',
  'form-dropdown': 'Liste déroulante',
  'highlight': 'Surlignage',
  'image': 'Image',
  'stamp': 'Tampon',
  'sticky-note': 'Note adhésive',
};

const STAMP_TYPES: { value: StampType; label: string }[] = [
  { value: 'approved', label: 'Approuvé' },
  { value: 'rejected', label: 'Rejeté' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'confidential', label: 'Confidentiel' },
  { value: 'draft', label: 'Brouillon' },
];

const FONT_FAMILIES: { value: FontFamily; label: string }[] = [
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'TimesRoman', label: 'Times' },
  { value: 'Courier', label: 'Courier' },
];

const FONT_SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];

// Outils qui posent du texte avec la police / taille / couleur courantes
const TEXT_TOOLS: Tool[] = ['text', 'form-text'];

interface InspectorProps {
  activeTool: Tool;
  selected: Annotation | null;
  onUpdate: (id: string, updates: Partial<Annotation>) => void;
  onDuplicate: (annotation: Annotation) => void;
  onDelete: (id: string) => void;
  textColor: string;
  onTextColorChange: (color: string) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  fontFamily: FontFamily;
  onFontFamilyChange: (font: FontFamily) => void;
  stampType: string;
  onStampTypeChange: (type: string) => void;
  /** Liste des annotations (AnnotationPanel), affichée sous les propriétés. */
  children?: ReactNode;
}

/** Champ numérique validé à la sortie du champ (une seule entrée d'historique). */
function DimensionField({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const rounded = Math.round(value);
  return (
    <label className="inspector-field">
      {label}
      <input
        // key : réinitialise le champ quand la valeur change ailleurs (drag, undo)
        key={rounded}
        type="number"
        min={5}
        defaultValue={rounded}
        className="inspector-input"
        onBlur={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v) && v >= 5 && v !== rounded) onCommit(v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        }}
      />
    </label>
  );
}

function SelectionProperties({ a, onUpdate }: { a: Annotation; onUpdate: InspectorProps['onUpdate'] }) {
  switch (a.type) {
    case 'text':
    case 'form-text':
      return (
        <div className="inspector-grid">
          <label className="inspector-field">
            Taille
            <select
              className="inspector-input"
              value={a.fontSize}
              onChange={(e) => onUpdate(a.id, { fontSize: Number(e.target.value) })}
            >
              {FONT_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="inspector-field">
            Couleur
            <input
              type="color"
              className="inspector-color"
              value={a.fontColor}
              onChange={(e) => onUpdate(a.id, { fontColor: e.target.value })}
            />
          </label>
        </div>
      );
    case 'stamp':
      return (
        <label className="inspector-field">
          Type de tampon
          <select
            className="inspector-input"
            value={a.stampType}
            onChange={(e) => onUpdate(a.id, { stampType: e.target.value as StampType })}
          >
            {STAMP_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      );
    case 'highlight':
      return (
        <label className="inspector-field">
          Couleur du surlignage
          <input
            type="color"
            className="inspector-color"
            value={a.highlightColor}
            onChange={(e) => onUpdate(a.id, { highlightColor: e.target.value })}
          />
        </label>
      );
    case 'sticky-note':
      return (
        <label className="inspector-field">
          Couleur de la note
          <input
            type="color"
            className="inspector-color"
            value={a.stickyNoteColor}
            onChange={(e) => onUpdate(a.id, { stickyNoteColor: e.target.value })}
          />
        </label>
      );
    default:
      return null;
  }
}

export function Inspector({
  activeTool,
  selected,
  onUpdate,
  onDuplicate,
  onDelete,
  textColor,
  onTextColorChange,
  fontSize,
  onFontSizeChange,
  fontFamily,
  onFontFamilyChange,
  stampType,
  onStampTypeChange,
  children,
}: InspectorProps) {
  const tool = findTool(activeTool);

  return (
    <aside className="inspector" aria-label="Propriétés">
      {selected ? (
        <section className="inspector-section">
          <span className="inspector-eyebrow">Sélection</span>
          <span className="inspector-title">{TYPE_LABELS[selected.type]}</span>
          <SelectionProperties a={selected} onUpdate={onUpdate} />
          <div className="inspector-grid">
            <DimensionField label="Largeur" value={selected.width} onCommit={(v) => onUpdate(selected.id, { width: v })} />
            <DimensionField label="Hauteur" value={selected.height} onCommit={(v) => onUpdate(selected.id, { height: v })} />
          </div>
          <div className="inspector-actions">
            <button type="button" className="inspector-btn" onClick={() => onDuplicate(selected)}>Dupliquer</button>
            <button type="button" className="inspector-btn inspector-btn--danger" onClick={() => onDelete(selected.id)}>Supprimer</button>
          </div>
        </section>
      ) : (
        <section className="inspector-section">
          <span className="inspector-eyebrow">Outil</span>
          <span className="inspector-title">{tool.label}</span>
          <p className="inspector-hint">{tool.hint}</p>

          {TEXT_TOOLS.includes(activeTool) && (
            <>
              <label className="inspector-field">
                Police
                <select
                  className="inspector-input"
                  value={fontFamily}
                  onChange={(e) => onFontFamilyChange(e.target.value as FontFamily)}
                >
                  {FONT_FAMILIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </label>
              <div className="inspector-grid">
                <label className="inspector-field">
                  Taille
                  <select
                    className="inspector-input"
                    value={fontSize}
                    onChange={(e) => onFontSizeChange(Number(e.target.value))}
                  >
                    {FONT_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="inspector-field">
                  Couleur
                  <input
                    type="color"
                    className="inspector-color"
                    value={textColor}
                    onChange={(e) => onTextColorChange(e.target.value)}
                  />
                </label>
              </div>
            </>
          )}

          {activeTool === 'stamp' && (
            <label className="inspector-field">
              Type de tampon
              <select
                className="inspector-input"
                value={stampType}
                onChange={(e) => onStampTypeChange(e.target.value)}
              >
                {STAMP_TYPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          )}
        </section>
      )}

      <div className="inspector-annotations">{children}</div>
    </aside>
  );
}
