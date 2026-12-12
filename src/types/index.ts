export type Tool =
  | 'select'
  | 'text'
  | 'signature'
  | 'checkbox'
  | 'draw'
  | 'redact'
  | 'form-text'
  | 'form-checkbox'
  | 'form-dropdown'
  | 'highlight'
  | 'image'
  | 'stamp'
  | 'sticky-note'
  | 'crop';

export type FontFamily = 'Helvetica' | 'TimesRoman' | 'Courier';

export type StampType = 'approved' | 'rejected' | 'urgent' | 'confidential' | 'draft';

// Common positional + identity fields shared by every annotation variant.
interface AnnotationBase {
  id: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextAnnotation extends AnnotationBase {
  type: 'text';
  content: string;
  fontSize: number;
  fontColor: string;
  fontFamily: FontFamily;
  bold?: boolean;
}

export interface SignatureAnnotation extends AnnotationBase {
  type: 'signature';
  content: string; // PNG data URL
}

export interface DrawingAnnotation extends AnnotationBase {
  type: 'drawing';
  content: string; // PNG data URL
  strokeColor?: string;
  strokeWidth?: number;
}

export interface CheckboxAnnotation extends AnnotationBase {
  type: 'checkbox';
  checked: boolean;
}

export interface RedactAnnotation extends AnnotationBase {
  type: 'redact';
}

export interface FormTextAnnotation extends AnnotationBase {
  type: 'form-text';
  content: string;
  fontSize: number;
  fontColor: string;
  fontFamily: FontFamily;
  bold?: boolean;
}

export interface FormCheckboxAnnotation extends AnnotationBase {
  type: 'form-checkbox';
  checked: boolean;
}

export interface FormDropdownAnnotation extends AnnotationBase {
  type: 'form-dropdown';
  content: string; // currently selected option
  options: string[];
  fontSize?: number;
  fontFamily?: FontFamily;
}

export interface HighlightAnnotation extends AnnotationBase {
  type: 'highlight';
  highlightColor: string;
}

export interface ImageAnnotation extends AnnotationBase {
  type: 'image';
  imageDataUrl: string;
}

export interface StampAnnotation extends AnnotationBase {
  type: 'stamp';
  stampType: StampType;
}

export interface StickyNoteAnnotation extends AnnotationBase {
  type: 'sticky-note';
  content: string;
  stickyNoteColor: string;
  stickyNoteExpanded?: boolean;
}

export type Annotation =
  | TextAnnotation
  | SignatureAnnotation
  | DrawingAnnotation
  | CheckboxAnnotation
  | RedactAnnotation
  | FormTextAnnotation
  | FormCheckboxAnnotation
  | FormDropdownAnnotation
  | HighlightAnnotation
  | ImageAnnotation
  | StampAnnotation
  | StickyNoteAnnotation;

export type AnnotationType = Annotation['type'];

// TypeScript's built-in Omit is NOT distributive over unions: `Omit<A|B, 'id'>`
// collapses to the intersection of keys, dropping variant-specific fields.
// This distributive variant preserves the discriminated union shape.
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

export type AnnotationDraft = DistributiveOmit<Annotation, 'id'>;

export interface PDFState {
  file: File | null;
  pdfBytes: Uint8Array | null;
  pdfUrl: string | null;
  numPages: number;
  currentPage: number;
  scale: number;
  annotations: Annotation[];
  isLoading: boolean;
  error: string | null;
}

export interface SavedSignature {
  id: string;
  dataUrl: string;
  createdAt: number;
}

export type ThemeMode = 'light' | 'dark';

/**
 * Exhaustiveness helper: place this in the default branch of a switch on a
 * discriminated union so the compiler errors if you ever forget a variant.
 */
export function assertNever(x: never): never {
  throw new Error(`Unhandled annotation variant: ${JSON.stringify(x)}`);
}

/** Options de la fenêtre de saisie de texte (titre et libellés selon l'usage). */
export interface TextInputOptions {
  title: string;
  subtitle?: string;
  placeholder?: string;
  /** Valeur pré-remplie, pour modifier un élément existant. */
  initialValue?: string;
  submitLabel?: string;
}
