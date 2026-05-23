import type { SavedSignature } from '../types';

export const STORAGE_KEY = 'pdf-editor-signatures';

export function loadSignatures(): SavedSignature[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is SavedSignature =>
        typeof s === 'object' &&
        s !== null &&
        typeof (s as SavedSignature).id === 'string' &&
        typeof (s as SavedSignature).dataUrl === 'string' &&
        typeof (s as SavedSignature).createdAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveSignatures(signatures: SavedSignature[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(signatures));
}
