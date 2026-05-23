import { PdfViewer } from '../PdfViewer';
import type { Annotation, FontFamily } from '../../types';

interface Props {
  isOpen: boolean;
  pdfBytes: Uint8Array | null;
  pdfUrl: string | null;
  getFreshBytes: () => Uint8Array | null;
  currentPage: number;
  annotations: Annotation[];
  textColor: string;
  fontSize: number;
  fontFamily: FontFamily;
  stampType: string;
  onClose: () => void;
}

// Preview is a read-only render — every interactive callback is a no-op so
// the user can't accidentally mutate the document while previewing it.
const NOOP = () => {};
const NOOP_RETURN_EMPTY = () => '';

export function PreviewModal({
  isOpen,
  pdfBytes,
  pdfUrl,
  getFreshBytes,
  currentPage,
  annotations,
  textColor,
  fontSize,
  fontFamily,
  stampType,
  onClose,
}: Props) {
  if (!isOpen) return null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Aperçu du document">
      <div className="modal-content modal-large">
        <div className="modal-header">
          <h2>Aperçu du document</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="modal-body">
          {pdfBytes && (
            <PdfViewer
              pdfBytes={pdfBytes}
              pdfUrl={pdfUrl}
              getFreshBytes={getFreshBytes}
              currentPage={currentPage}
              scale={1}
              annotations={annotations}
              activeTool="select"
              onAddAnnotation={NOOP_RETURN_EMPTY}
              onUpdateAnnotation={NOOP}
              onDeleteAnnotation={NOOP}
              onOpenSignature={NOOP}
              onOpenTextInput={NOOP}
              textColor={textColor}
              fontSize={fontSize}
              fontFamily={fontFamily}
              selectedAnnotationId={null}
              onSelectionChange={NOOP}
              stampType={stampType}
            />
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}
