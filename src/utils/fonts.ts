import type { FontFamily } from '../types';

/**
 * Métriques partagées entre l'affichage (navigateur) et l'export (pdf-lib)
 * des annotations texte : ce qu'on voit à l'écran doit tomber au même
 * endroit dans le PDF téléchargé.
 */
export const TEXT_LINE_HEIGHT = 1.2; // en multiple de la taille de police
export const TEXT_PAD_X = 4; // marge intérieure, en points PDF
export const TEXT_PAD_Y = 2;
// Position de la première ligne de base sous le haut de la ligne, en
// multiple de la taille : demi-interligne ((1.2 - 0.925) / 2) + jambage
// supérieur Helvetica (0.718) ≈ 0.86.
export const FIRST_BASELINE = 0.86;

/** Nom de police CSS équivalent à une police standard PDF. */
export function cssFontFamily(family?: FontFamily): string {
  switch (family) {
    case 'TimesRoman':
      return '"Times New Roman", Times, serif';
    case 'Courier':
      return '"Courier New", Courier, monospace';
    default:
      return 'Helvetica, Arial, sans-serif';
  }
}
