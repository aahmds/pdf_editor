import type { Tool } from '../types';
import type { IconName } from './icons';

export interface RailTool {
  id: Tool;
  short: string;
  label: string;
  hint: string;
  icon: IconName;
}

export interface RailGroup {
  name: string;
  tools: RailTool[];
}

// Outils d'annotation rangés par intention. Les opérations sur le document
// entier (fusion, OCR, compression…) sont dans « Outils du document ».
export const TOOL_GROUPS: RailGroup[] = [
  {
    name: 'Annoter',
    tools: [
      { id: 'select', short: 'Sélection', label: 'Sélection', hint: 'Cliquez une annotation pour la déplacer ou la redimensionner', icon: 'select' },
      { id: 'text', short: 'Texte', label: 'Texte', hint: 'Cliquez sur la page pour placer un texte', icon: 'text' },
      { id: 'highlight', short: 'Surligner', label: 'Surligner', hint: 'Glissez sur un passage pour le surligner', icon: 'highlight' },
      { id: 'draw', short: 'Dessin', label: 'Dessin libre', hint: 'Dessinez à main levée sur la page', icon: 'draw' },
      { id: 'sticky-note', short: 'Note', label: 'Note adhésive', hint: 'Cliquez pour coller une note', icon: 'note' },
      { id: 'checkbox', short: 'Coche', label: 'Coche', hint: 'Cliquez pour placer une coche', icon: 'check' },
    ],
  },
  {
    name: 'Signer',
    tools: [
      { id: 'signature', short: 'Signature', label: 'Signature', hint: 'Cliquez sur la page, puis dessinez ou choisissez une signature', icon: 'signature' },
      { id: 'stamp', short: 'Tampon', label: 'Tampon', hint: 'Choisissez le type de tampon à droite, puis cliquez sur la page', icon: 'stamp' },
      { id: 'image', short: 'Image', label: 'Image', hint: 'Cliquez sur la page pour insérer une image', icon: 'image' },
    ],
  },
  {
    name: 'Formulaire',
    tools: [
      { id: 'form-text', short: 'Champ', label: 'Champ texte', hint: 'Cliquez pour placer un champ de saisie', icon: 'formText' },
      { id: 'form-checkbox', short: 'Case', label: 'Case à cocher', hint: 'Cliquez pour placer une case', icon: 'formCheckbox' },
      { id: 'form-dropdown', short: 'Liste', label: 'Liste déroulante', hint: 'Cliquez pour placer une liste de choix', icon: 'formDropdown' },
    ],
  },
  {
    name: 'Protéger',
    tools: [
      { id: 'redact', short: 'Caviarder', label: 'Caviardage', hint: 'Glissez sur un passage pour le masquer définitivement', icon: 'redact' },
    ],
  },
];

const CROP_TOOL: RailTool = {
  id: 'crop',
  short: 'Recadrer',
  label: 'Recadrage',
  hint: 'Glissez pour choisir la zone à conserver — Échap pour annuler',
  icon: 'select',
};

/** Outil correspondant à un id (le recadrage n'est pas dans le rail). */
export function findTool(id: Tool): RailTool {
  for (const group of TOOL_GROUPS) {
    const found = group.tools.find((t) => t.id === id);
    if (found) return found;
  }
  return CROP_TOOL;
}
