import { useState, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import { usePdfEditor } from '../hooks/usePdfEditor';
import type { Annotation, FontFamily, ThemeMode, TextInputOptions } from '../types';
import { TopBar } from './TopBar';
import { ToolRail } from './ToolRail';
import { TOOL_GROUPS } from './toolGroups';
import { StatusBar } from './StatusBar';
import { Inspector } from './Inspector';
import { CommandPalette, type PaletteCommand } from './CommandPalette';
import { FileDropzone } from './FileDropzone';
import { PdfViewer } from './PdfViewer';
import { TextInputModal } from './TextInputModal';
import PageThumbnails from './PageThumbnails';
import { MergeModal } from './modals/MergeModal';
import { SplitModal } from './modals/SplitModal';
import { PasswordModal } from './modals/PasswordModal';
import { WatermarkModal } from './modals/WatermarkModal';
import { OcrResultModal } from './modals/OcrResultModal';
import { PreviewModal } from './modals/PreviewModal';

// Lazy-load heavy/rarely-used panels so their code (and react-signature-canvas
// for SignatureModal) is only fetched when the user actually opens them.
const SignatureModal = lazy(() => import('./SignatureModal').then(m => ({ default: m.SignatureModal })));
const AnnotationPanel = lazy(() => import('./AnnotationPanel'));
import {
  mergePdfs,
  splitPdf,
  deletePage,
  reorderPages,
  exportPageAsImage,
  protectPdf,
  runOcr,
  rotatePage,
  compressPdf,
  addWatermark,
  addPageNumbers,
  cropPage,
  exportPageAsJpeg,
} from '../utils/pdfOperations';
import { convertToPdf } from '../utils/fileConverter';
import { addToFileHistory, getFileHistory, clearFileHistory, getStoredFile, type FileHistoryEntry } from '../utils/fileHistory';
import { SearchBar } from './SearchBar';
import type { MenuGroup } from './MenuBar';
import { saveAs } from 'file-saver';

export function Editor() {
  const {
    state,
    activeTool,
    setActiveTool,
    isSaving,
    loadFile,
    getFreshBytes,
    setNumPages,
    setCurrentPage,
    setScale,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    undo,
    redo,
    canUndo,
    canRedo,
    savePdf,
    clearError,
    reset,
  } = usePdfEditor();

  // UI state
  const [darkMode, setDarkMode] = useState<ThemeMode>('light');
  const [operationError, setOperationError] = useState<string | null>(null);
  const [textColor, setTextColor] = useState('#000000');
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState<FontFamily>('Helvetica');
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  // Nouvelle interface : pages à gauche et propriétés à droite visibles par défaut
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [showAnnotationPanel, setShowAnnotationPanel] = useState(true);
  const [showPalette, setShowPalette] = useState(false);

  // Modals: which one (if any) is currently open. Each modal owns its own
  // input state internally — Editor just orchestrates open/close and runs
  // the business handler that the modal calls back into.
  type ActiveModal = 'merge' | 'split' | 'password' | 'watermark' | 'preview' | null;
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [ocrResult, setOcrResult] = useState<string | null>(null);

  const [showSearch, setShowSearch] = useState(false);
  // Recherche lancée depuis la palette : la key remonte SearchBar pré-rempli
  const [searchSeed, setSearchSeed] = useState({ key: 0, query: '' });
  const [fileHistory, setFileHistory] = useState<FileHistoryEntry[]>([]);
  const [stampType, setStampType] = useState('approved');

  // Processing flags (kept separate from modal state because operations
  // outside modals also use them — e.g. rotate, compress)
  const [isConverting, setIsConverting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState<string | null>(null);
  const [clipboardAnnotation, setClipboardAnnotation] = useState<typeof state.annotations[0] | null>(null);

  // Helper to reload PDF from modified bytes
  const reloadFromBytes = useCallback(
    async (bytes: Uint8Array, fileName: string) => {
      const file = new File([bytes.buffer as ArrayBuffer], fileName, { type: 'application/pdf' });
      await loadFile(file);
    },
    [loadFile]
  );

  // Keyboard shortcuts: see useEffect after handlePrint (needs its definition)

  // Changement de page : revenir en haut de la zone de lecture (sinon on
  // arrive sur la nouvelle page à la position de défilement de l'ancienne)
  const viewerScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = viewerScrollRef.current;
    if (el) {
      el.scrollTop = 0;
      el.scrollLeft = 0;
    }
  }, [state.currentPage]);

  // Load file history on mount
  useEffect(() => {
    setFileHistory(getFileHistory());
  }, []);

  // Signature modal handlers
  const [signatureCallback, setSignatureCallback] = useState<
    ((dataUrl: string) => void) | null
  >(null);

  const handleOpenSignature = useCallback((callback: (dataUrl: string) => void) => {
    setSignatureCallback(() => callback);
  }, []);

  const handleSignatureSave = useCallback(
    (dataUrl: string) => {
      if (signatureCallback) {
        signatureCallback(dataUrl);
        setSignatureCallback(null);
      }
    },
    [signatureCallback]
  );

  // Text input modal handlers
  const [textInputRequest, setTextInputRequest] = useState<{
    callback: (text: string) => void;
    options: TextInputOptions;
    seq: number;
  } | null>(null);

  const handleOpenTextInput = useCallback(
    (callback: (text: string) => void, options: TextInputOptions) => {
      setTextInputRequest((prev) => ({ callback, options, seq: (prev?.seq ?? 0) + 1 }));
    },
    []
  );

  const handleTextSubmit = useCallback(
    (text: string) => {
      if (textInputRequest) {
        textInputRequest.callback(text);
        setTextInputRequest(null);
      }
    },
    [textInputRequest]
  );

  // La sélection n'a de sens qu'avec l'outil sélection : la vider quand on
  // passe à un autre outil évite une bordure orpheline non manipulable.
  useEffect(() => {
    if (activeTool !== 'select') {
      setSelectedAnnotationId(null);
    }
  }, [activeTool]);

  // Annotation panel handlers
  const handleSelectAnnotation = useCallback((id: string, page: number) => {
    setSelectedAnnotationId(id);
    setCurrentPage(page);
    // La manipulation (drag, resize, ×) n'est possible qu'en mode sélection
    setActiveTool('select');
  }, [setCurrentPage, setActiveTool]);

  const handleDeleteAnnotation = useCallback(
    (id: string) => {
      deleteAnnotation(id);
      if (selectedAnnotationId === id) {
        setSelectedAnnotationId(null);
      }
    },
    [deleteAnnotation, selectedAnnotationId]
  );

  // Page operations handlers
  const handleDeletePage = useCallback(
    async (pageNum: number) => {
      if (state.numPages <= 1) return; // Can't delete the only page
      try {
        const bytes = getFreshBytes();
        if (!bytes) return;
        // deletePage expects 0-indexed page index
        const modifiedBytes = await deletePage(bytes, pageNum - 1);
        await reloadFromBytes(modifiedBytes, state.file?.name || 'document.pdf');
      } catch (err) {
        console.error('Failed to delete page:', err);
        setOperationError('Échec de la suppression de la page.');
      }
    },
    [getFreshBytes, state.file?.name, state.numPages, reloadFromBytes]
  );

  const handleMovePage = useCallback(
    async (fromPage: number, toPage: number) => {
      try {
        const bytes = getFreshBytes();
        if (!bytes) return;
        // reorderPages expects a newOrder array (0-indexed)
        // Build the new order by swapping from and to
        const order = Array.from({ length: state.numPages }, (_, i) => i);
        const fromIdx = fromPage - 1;
        const toIdx = toPage - 1;
        order.splice(fromIdx, 1);
        order.splice(toIdx, 0, fromIdx);
        const modifiedBytes = await reorderPages(bytes, order);
        await reloadFromBytes(modifiedBytes, state.file?.name || 'document.pdf');
      } catch (err) {
        console.error('Failed to move page:', err);
        setOperationError('Échec du déplacement de la page.');
      }
    },
    [getFreshBytes, state.file?.name, state.numPages, reloadFromBytes]
  );

  // PDF operations handlers — each receives its inputs from the modal so the
  // handler doesn't need to read modal-internal state.
  const handleMerge = useCallback(async (files: File[]) => {
    if (files.length === 0 || isConverting) return;
    setIsConverting(true);
    try {
      // Deduplicate files by name
      const seen = new Set<string>();
      const uniqueFiles = files.filter((f) => {
        if (seen.has(f.name)) return false;
        seen.add(f.name);
        return true;
      });

      // Convert all selected files to PDF (wrapped as File for mergePdfs)
      const pdfFiles: File[] = [];
      const failedFiles: string[] = [];

      for (const file of uniqueFiles) {
        try {
          const pdfBytes = await convertToPdf(file);
          pdfFiles.push(
            new File([pdfBytes.buffer as ArrayBuffer], file.name, { type: 'application/pdf' })
          );
        } catch (err) {
          console.error(`Conversion failed for ${file.name}:`, err);
          failedFiles.push(file.name);
        }
      }
      if (failedFiles.length > 0) {
        alert(`Conversion échouée pour: ${failedFiles.join(', ')}. Les autres fichiers seront fusionnés.`);
      }
      if (pdfFiles.length < 1) return;

      const mergedBytes = await mergePdfs(pdfFiles);

      const timestamp = new Date().toISOString().slice(0, 10);
      saveAs(
        new Blob([mergedBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `merged_${timestamp}.pdf`
      );

      setActiveModal(null);
    } catch (err) {
      console.error('Merge failed:', err);
      alert('La fusion a échoué: ' + (err instanceof Error ? err.message : 'Erreur inconnue'));
    } finally {
      setIsConverting(false);
    }
  }, [isConverting]);

  const handleSplit = useCallback(async (range: { start: number; end: number }) => {
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      if (range.start < 1 || range.end > state.numPages || range.start > range.end) return;
      const ranges: [number, number][] = [[range.start - 1, range.end - 1]];
      const parts = await splitPdf(bytes, ranges);

      parts.forEach((part, index) => {
        const timestamp = new Date().toISOString().slice(0, 10);
        saveAs(
          new Blob([part.buffer as ArrayBuffer], { type: 'application/pdf' }),
          `split_${timestamp}_part${index + 1}.pdf`
        );
      });

      setActiveModal(null);
    } catch (err) {
      console.error('Split failed:', err);
      setOperationError('Échec de la division du PDF.');
    } finally {
      setIsProcessing(false);
    }
  }, [getFreshBytes, state.numPages]);

  const handleExportImages = useCallback(async () => {
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;

      for (let i = 0; i < state.numPages; i++) {
        setProcessingMessage(`Export PNG : page ${i + 1}/${state.numPages}…`);
        // exportPageAsImage returns a Blob
        const blob = await exportPageAsImage(bytes, i, 2);
        saveAs(blob, `page_${i + 1}.png`);
      }

    } catch (err) {
      console.error('Export images failed:', err);
      setOperationError('Échec de l\'export des images.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage(null);
    }
  }, [getFreshBytes, state.numPages]);

  const handlePasswordProtect = useCallback(async (password: string) => {
    if (!password) return;
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      const protectedBytes = await protectPdf(bytes, password);

      const timestamp = new Date().toISOString().slice(0, 10);
      saveAs(
        new Blob([protectedBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `protected_${timestamp}.pdf`
      );

      setActiveModal(null);
    } catch (err) {
      console.error('Password protection failed:', err);
      setOperationError('Échec de la protection par mot de passe.');
    } finally {
      setIsProcessing(false);
    }
  }, [getFreshBytes]);

  const handleOcr = useCallback(async () => {
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      // exportPageAsImage returns a Blob directly
      const blob = await exportPageAsImage(bytes, state.currentPage, 2);
      const ocrText = await runOcr(blob);

      setOcrResult(ocrText);
    } catch (err) {
      console.error('OCR failed:', err);
      setOperationError('Échec de la reconnaissance OCR.');
    } finally {
      setIsProcessing(false);
    }
  }, [getFreshBytes, state.currentPage]);

  const handlePreview = useCallback(() => {
    setActiveModal('preview');
  }, []);

  // Track file history when loading
  const handleFileSelect = useCallback(async (file: File) => {
    addToFileHistory(file);
    setFileHistory(getFileHistory());
    await loadFile(file);
  }, [loadFile]);

  // Rouvrir un fichier récent depuis son blob stocké en IndexedDB
  const handleOpenRecent = useCallback(async (entry: FileHistoryEntry) => {
    const file = await getStoredFile(entry.name);
    if (file) {
      await handleFileSelect(file);
    } else {
      alert(`« ${entry.name} » n'est plus disponible. Rouvrez-le manuellement.`);
    }
  }, [handleFileSelect]);

  // New feature handlers
  const handleRotatePage = useCallback(async () => {
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      const rotatedBytes = await rotatePage(bytes, state.currentPage, 90);
      await reloadFromBytes(rotatedBytes, state.file?.name || 'document.pdf');
    } catch (err) {
      console.error('Rotation failed:', err);
      setOperationError('Échec de la rotation.');
    } finally {
      setIsProcessing(false);
    }
  }, [getFreshBytes, state.currentPage, state.file?.name, reloadFromBytes]);

  const handleCompress = useCallback(async () => {
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      const originalSize = bytes.length;
      const compressedBytes = await compressPdf(bytes);
      const newSize = compressedBytes.length;
      const reduction = Math.round((1 - newSize / originalSize) * 100);
      const timestamp = new Date().toISOString().slice(0, 10);
      saveAs(
        new Blob([compressedBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `compressed_${timestamp}.pdf`
      );
      alert(`PDF compressé ! Réduction: ${reduction}% (${(originalSize / 1024).toFixed(0)} Ko → ${(newSize / 1024).toFixed(0)} Ko)`);
    } catch (err) {
      console.error('Compression failed:', err);
      setOperationError('Échec de la compression.');
    } finally {
      setIsProcessing(false);
    }
  }, [getFreshBytes]);

  const handleWatermark = useCallback(async (options: { text: string; opacity: number; fontSize: number }) => {
    if (!options.text.trim()) return;
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      const watermarkedBytes = await addWatermark(bytes, options.text, {
        opacity: options.opacity,
        fontSize: options.fontSize,
      });
      const timestamp = new Date().toISOString().slice(0, 10);
      saveAs(
        new Blob([watermarkedBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `watermarked_${timestamp}.pdf`
      );
      setActiveModal(null);
    } catch (err) {
      console.error('Watermark failed:', err);
      setOperationError('Échec de l\'ajout du filigrane.');
    } finally {
      setIsProcessing(false);
    }
  }, [getFreshBytes]);

  const handleAddPageNumbers = useCallback(async () => {
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      const numberedBytes = await addPageNumbers(bytes);
      const timestamp = new Date().toISOString().slice(0, 10);
      saveAs(
        new Blob([numberedBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `numbered_${timestamp}.pdf`
      );
    } catch (err) {
      console.error('Page numbers failed:', err);
      setOperationError('Échec de la numérotation.');
    } finally {
      setIsProcessing(false);
    }
  }, [getFreshBytes]);

  // L'outil « crop » active une sélection au drag dans PdfViewer ;
  // la zone choisie arrive ici (coordonnées PDF, origine en haut à gauche).
  const handleCropSelect = useCallback(
    async (rect: { x: number; y: number; width: number; height: number }) => {
      setIsProcessing(true);
      try {
        const bytes = getFreshBytes();
        if (!bytes) return;
        const croppedBytes = await cropPage(bytes, state.currentPage, rect);
        await reloadFromBytes(croppedBytes, state.file?.name || 'document.pdf');
      } catch (err) {
        console.error('Crop failed:', err);
        setOperationError('Échec du recadrage.');
      } finally {
        setIsProcessing(false);
        setActiveTool('select');
      }
    },
    [getFreshBytes, state.currentPage, state.file?.name, reloadFromBytes, setActiveTool]
  );

  const handleExportJpeg = useCallback(async () => {
    setIsProcessing(true);
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      for (let i = 0; i < state.numPages; i++) {
        setProcessingMessage(`Export JPEG : page ${i + 1}/${state.numPages}…`);
        const blob = await exportPageAsJpeg(bytes, i, 2);
        saveAs(blob, `page_${i + 1}.jpg`);
      }
    } catch (err) {
      console.error('JPEG export failed:', err);
      setOperationError('Échec de l\'export JPEG.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage(null);
    }
  }, [getFreshBytes, state.numPages]);

  const handlePrint = useCallback(async () => {
    try {
      const bytes = getFreshBytes();
      if (!bytes) return;
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = url;
      const cleanup = () => {
        if (iframe.parentNode) document.body.removeChild(iframe);
        URL.revokeObjectURL(url);
      };
      document.body.appendChild(iframe);
      iframe.onload = () => {
        iframe.contentWindow?.print();
        setTimeout(cleanup, 1000);
      };
      iframe.onerror = cleanup;
      // Safety timeout: cleanup even if onload/onerror never fire
      setTimeout(cleanup, 10000);
    } catch (err) {
      console.error('Print failed:', err);
      setOperationError('Échec de l\'impression.');
    }
  }, [getFreshBytes]);

  // Keyboard shortcuts (placé après handlePrint : le tableau de deps y fait référence)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ne pas intercepter les touches quand l'utilisateur tape dans un champ
      // (recherche, modals, numéro de page…) : Backspace y supprimerait
      // l'annotation sélectionnée et les flèches changeraient de page.
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      ) {
        return;
      }
      // Avec Shift, e.key est en majuscule ('Z') : normaliser pour que
      // Cmd+Shift+Z (rétablir) soit bien reconnu.
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (e.ctrlKey || e.metaKey) {
        if (key === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
          e.preventDefault();
          redo();
        } else if (key === 's') {
          e.preventDefault();
          savePdf();
        } else if (key === 'f') {
          e.preventDefault();
          setShowSearch(true);
        } else if (key === 'k') {
          e.preventDefault();
          if (state.pdfBytes) setShowPalette(true);
        } else if (key === 'p') {
          e.preventDefault();
          handlePrint();
        } else if (key === '+' || key === '=') {
          e.preventDefault();
          setScale(state.scale + 0.25);
        } else if (key === '-') {
          e.preventDefault();
          setScale(state.scale - 0.25);
        } else if (key === 'c' && selectedAnnotationId) {
          e.preventDefault();
          const ann = state.annotations.find((a) => a.id === selectedAnnotationId);
          if (ann) setClipboardAnnotation(ann);
        } else if (key === 'v' && clipboardAnnotation) {
          e.preventDefault();
          addAnnotation({
            ...clipboardAnnotation,
            page: state.currentPage,
            x: clipboardAnnotation.x + 20,
            y: clipboardAnnotation.y + 20,
          });
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedAnnotationId && activeTool === 'select') {
          e.preventDefault();
          deleteAnnotation(selectedAnnotationId);
          setSelectedAnnotationId(null);
        }
      } else if (e.key === 'Escape') {
        setSelectedAnnotationId(null);
        setActiveTool('select');
      } else if (e.key === 'ArrowLeft') {
        if (state.currentPage > 0) {
          setCurrentPage(state.currentPage - 1);
        }
      } else if (e.key === 'ArrowRight') {
        if (state.currentPage < state.numPages - 1) {
          setCurrentPage(state.currentPage + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedAnnotationId,
    activeTool,
    state.currentPage,
    state.numPages,
    state.scale,
    state.annotations,
    state.pdfBytes,
    undo,
    redo,
    savePdf,
    setScale,
    handlePrint,
    deleteAnnotation,
    setCurrentPage,
    setActiveTool,
    clipboardAnnotation,
    addAnnotation,
  ]);

  const hasFile = !!state.pdfBytes;
  const isDark = darkMode === 'dark';

  const menuGroups: MenuGroup[] = [
    {
      label: 'Fichier',
      items: [
        { label: 'Nouveau', shortcut: '', onClick: () => { if (hasFile && window.confirm('Voulez-vous vraiment réinitialiser ?')) reset(); }, disabled: !hasFile },
        { label: 'Sauvegarder', shortcut: '⌘S', onClick: savePdf, disabled: !hasFile || isSaving },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Fusionner des fichiers…', onClick: () => setActiveModal('merge'), disabled: !hasFile },
        { label: 'Diviser le PDF…', onClick: () => setActiveModal('split'), disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Exporter en images (PNG)', onClick: handleExportImages, disabled: !hasFile },
        { label: 'Exporter en JPEG', onClick: handleExportJpeg, disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Imprimer', shortcut: '⌘P', onClick: handlePrint, disabled: !hasFile },
      ],
    },
    {
      label: 'Édition',
      items: [
        { label: 'Annuler', shortcut: '⌘Z', onClick: undo, disabled: !canUndo },
        { label: 'Rétablir', shortcut: '⌘⇧Z', onClick: redo, disabled: !canRedo },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Copier annotation', shortcut: '⌘C', onClick: () => {
          const ann = state.annotations.find((a) => a.id === selectedAnnotationId);
          if (ann) setClipboardAnnotation(ann);
        }, disabled: !selectedAnnotationId },
        { label: 'Coller annotation', shortcut: '⌘V', onClick: () => {
          if (clipboardAnnotation) {
            addAnnotation({ ...clipboardAnnotation, page: state.currentPage, x: clipboardAnnotation.x + 20, y: clipboardAnnotation.y + 20 });
          }
        }, disabled: !clipboardAnnotation },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Supprimer annotation', shortcut: 'Suppr', onClick: () => {
          if (selectedAnnotationId) { deleteAnnotation(selectedAnnotationId); setSelectedAnnotationId(null); }
        }, disabled: !selectedAnnotationId },
      ],
    },
    {
      label: 'Affichage',
      items: [
        { label: 'Zoom avant', shortcut: '⌘+', onClick: () => setScale(Math.min(3, state.scale + 0.25)), disabled: !hasFile || state.scale >= 3 },
        { label: 'Zoom arrière', shortcut: '⌘-', onClick: () => setScale(Math.max(0.5, state.scale - 0.25)), disabled: !hasFile || state.scale <= 0.5 },
        { label: 'Zoom 100%', onClick: () => setScale(1), disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Mode sombre', type: 'toggle', checked: isDark, onClick: () => setDarkMode(isDark ? 'light' : 'dark') },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Panneau des pages', type: 'toggle', checked: showThumbnails, onClick: () => setShowThumbnails(!showThumbnails) },
        { label: 'Panneau propriétés', type: 'toggle', checked: showAnnotationPanel, onClick: () => setShowAnnotationPanel(!showAnnotationPanel) },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Aperçu', onClick: handlePreview, disabled: !hasFile },
      ],
    },
    {
      label: 'Insertion',
      items: [
        { label: 'Texte', onClick: () => setActiveTool('text'), disabled: !hasFile },
        { label: 'Signature', onClick: () => setActiveTool('signature'), disabled: !hasFile },
        { label: 'Image', onClick: () => setActiveTool('image'), disabled: !hasFile },
        { label: 'Tampon', onClick: () => setActiveTool('stamp'), disabled: !hasFile },
        { label: 'Note adhésive', onClick: () => setActiveTool('sticky-note'), disabled: !hasFile },
        { label: 'Case à cocher', onClick: () => setActiveTool('checkbox'), disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Dessin libre', onClick: () => setActiveTool('draw'), disabled: !hasFile },
        { label: 'Surlignage', onClick: () => setActiveTool('highlight'), disabled: !hasFile },
        { label: 'Caviardage', onClick: () => setActiveTool('redact'), disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Champ formulaire texte', onClick: () => setActiveTool('form-text'), disabled: !hasFile },
        { label: 'Case formulaire', onClick: () => setActiveTool('form-checkbox'), disabled: !hasFile },
        { label: 'Liste déroulante', onClick: () => setActiveTool('form-dropdown'), disabled: !hasFile },
      ],
    },
    {
      label: 'Outils',
      items: [
        { label: 'Rechercher…', shortcut: '⌘F', onClick: () => setShowSearch(true), disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Reconnaissance OCR', onClick: handleOcr, disabled: !hasFile },
        { label: 'Rotation de page', onClick: handleRotatePage, disabled: !hasFile },
        { label: 'Compresser le PDF', onClick: handleCompress, disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Filigrane…', onClick: () => setActiveModal('watermark'), disabled: !hasFile },
        { label: 'Numéroter les pages', onClick: handleAddPageNumbers, disabled: !hasFile },
        { label: 'Recadrer la page (sélectionnez la zone)', onClick: () => setActiveTool('crop'), disabled: !hasFile },
        { type: 'separator', label: '', onClick: () => {} },
        { label: 'Protection mot de passe…', onClick: () => setActiveModal('password'), disabled: !hasFile },
      ],
    },
    {
      label: 'Aide',
      items: [
        { label: 'Raccourcis clavier', onClick: () => alert('⌘K Palette de commandes\n⌘Z Annuler\n⌘⇧Z Rétablir\n⌘S Sauvegarder\n⌘F Rechercher\n⌘P Imprimer\n⌘+ Zoom avant\n⌘- Zoom arrière\n⌘C Copier annotation\n⌘V Coller annotation\nSuppr Supprimer annotation\n← → Navigation pages\nEchap Désélectionner') },
        { label: 'Dépôt GitHub', onClick: () => window.open('https://github.com/aahmds/pdf_editor', '_blank') },
        { label: 'À propos de PDF Editor Pro', onClick: () => alert(`PDF Editor Pro\nVersion ${__APP_VERSION__}\n\nÉditeur PDF complet avec annotations, fusion, OCR, et plus.`) },
      ],
    },
  ];

  // « Outils du document » : un seul menu qui regroupe les opérations sur le
  // fichier entier (Fichier, Outils, Affichage, Aide). Édition et Insertion
  // restent accessibles via la barre du haut, le rail d'outils et ⌘K.
  const separator = { type: 'separator' as const, label: '', onClick: () => {} };
  const documentMenu: MenuGroup[] = [
    {
      label: 'Outils du document ▾',
      items: menuGroups
        .filter((g) => g.label !== 'Édition' && g.label !== 'Insertion')
        .flatMap((g, i) => (i === 0 ? g.items : [separator, ...g.items])),
    },
  ];

  // Palette ⌘K : tous les outils du rail + toutes les commandes des menus
  const paletteCommands: PaletteCommand[] = [
    ...TOOL_GROUPS.flatMap((g) =>
      g.tools.map((t) => ({
        id: `tool-${t.id}`,
        label: t.label,
        group: `Outil · ${g.name}`,
        run: () => setActiveTool(t.id),
      }))
    ),
    ...menuGroups
      .filter((g) => g.label !== 'Insertion')
      .flatMap((g) =>
        g.items
          .filter((item) => item.type !== 'separator' && !item.disabled)
          .map((item) => ({
            id: `${g.label}-${item.label}`,
            label: item.type === 'toggle' ? `${item.label} : ${item.checked ? 'masquer' : 'afficher'}` : item.label,
            group: g.label,
            shortcut: item.shortcut || undefined,
            run: item.onClick,
          }))
      ),
  ];

  const selectedAnnotation = state.annotations.find((a) => a.id === selectedAnnotationId) ?? null;

  const handleDuplicateAnnotation = (annotation: Annotation) => {
    const newId = addAnnotation({ ...annotation, x: annotation.x + 20, y: annotation.y + 20 });
    setSelectedAnnotationId(newId);
  };

  return (
    <div className={`editor ${isDark ? 'dark-mode' : ''}`}>
      <TopBar
        hasFile={hasFile}
        fileName={state.file?.name ?? null}
        numPages={state.numPages}
        annotationCount={state.annotations.length}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onOpenPalette={() => setShowPalette(true)}
        documentMenu={documentMenu}
        darkMode={isDark}
        onDownload={savePdf}
        isSaving={isSaving}
      />

      <div className="editor-content">
        {hasFile && (
          <ToolRail activeTool={activeTool} onSelectTool={setActiveTool} disabled={!hasFile} />
        )}

        {hasFile && (
        <PageThumbnails
          pdfBytes={state.pdfBytes}
          pdfUrl={state.pdfUrl}
          getFreshBytes={getFreshBytes}
          numPages={state.numPages}
          currentPage={state.currentPage + 1}
          onPageSelect={(page) => setCurrentPage(page - 1)}
          isOpen={showThumbnails}
          onToggle={() => setShowThumbnails(!showThumbnails)}
          onDeletePage={handleDeletePage}
          onMovePage={handleMovePage}
        />
        )}

        <div className="editor-main" ref={viewerScrollRef}>
          {state.isLoading ? (
            <div className="loading-state">
              <span className="loading-spinner" />
              <p>Chargement du PDF...</p>
            </div>
          ) : state.error && !state.pdfBytes ? (
            <div className="error-state">
              <span className="error-icon">⚠️</span>
              <p>{state.error}</p>
              <button className="btn-primary" onClick={() => window.location.reload()}>
                Réessayer
              </button>
            </div>
          ) : !state.pdfBytes ? (
            <>
              <FileDropzone onFileSelect={handleFileSelect} />
              {fileHistory.length > 0 && (
                <div className="file-history">
                  <div className="file-history-header">
                    <span>Fichiers récents</span>
                    <button className="file-history-clear" onClick={() => { clearFileHistory(); setFileHistory([]); }} aria-label="Effacer l'historique">Effacer</button>
                  </div>
                  <ul className="file-history-list">
                    {fileHistory.map((entry) => (
                      <li key={entry.name + entry.lastOpened} className="file-history-item">
                        <button
                          type="button"
                          onClick={() => handleOpenRecent(entry)}
                          title={`Rouvrir ${entry.name}`}
                          style={{
                            all: 'unset',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            width: '100%',
                          }}
                        >
                          <span className="file-history-name">{entry.name}</span>
                          <span className="file-history-size">{(entry.size / 1024).toFixed(0)} Ko</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <>
              {(state.error || operationError) && (
                <div className="error-banner">
                  <p>{state.error || operationError}</p>
                  <button className="error-banner-close" aria-label="Fermer le message d'erreur" onClick={() => { clearError(); setOperationError(null); }}>×</button>
                </div>
              )}
              {isProcessing && (
                <div className="processing-overlay">
                  <span className="loading-spinner" />
                  <p>{processingMessage || 'Traitement en cours...'}</p>
                </div>
              )}
              <PdfViewer
                pdfBytes={state.pdfBytes}
                pdfUrl={state.pdfUrl}
                getFreshBytes={getFreshBytes}
                currentPage={state.currentPage}
                scale={state.scale}
                annotations={state.annotations}
                activeTool={activeTool}
                onAddAnnotation={addAnnotation}
                onUpdateAnnotation={updateAnnotation}
                onDeleteAnnotation={deleteAnnotation}
                onOpenSignature={handleOpenSignature}
                onOpenTextInput={handleOpenTextInput}
                textColor={textColor}
                fontSize={fontSize}
                fontFamily={fontFamily}
                selectedAnnotationId={selectedAnnotationId}
                onSelectionChange={setSelectedAnnotationId}
                stampType={stampType}
                onNumPages={setNumPages}
                onCropSelect={handleCropSelect}
              />
            </>
          )}
        </div>

        {hasFile && showAnnotationPanel && (
          <Inspector
            activeTool={activeTool}
            selected={selectedAnnotation}
            onUpdate={updateAnnotation}
            onDuplicate={handleDuplicateAnnotation}
            onDelete={handleDeleteAnnotation}
            textColor={textColor}
            onTextColorChange={setTextColor}
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
            fontFamily={fontFamily}
            onFontFamilyChange={setFontFamily}
            stampType={stampType}
            onStampTypeChange={setStampType}
          >
            <Suspense fallback={null}>
              <AnnotationPanel
                annotations={state.annotations}
                currentPage={state.currentPage}
                numPages={state.numPages}
                selectedId={selectedAnnotationId}
                onSelectAnnotation={handleSelectAnnotation}
                onDeleteAnnotation={handleDeleteAnnotation}
                isOpen={true}
                onToggle={() => setShowAnnotationPanel(false)}
              />
            </Suspense>
          </Inspector>
        )}
      </div>

      {hasFile && (
        <StatusBar
          currentPage={state.currentPage}
          numPages={state.numPages}
          scale={state.scale}
          onPageChange={setCurrentPage}
          onScaleChange={setScale}
        />
      )}

      {showPalette && hasFile && (
        <CommandPalette
          commands={paletteCommands}
          onClose={() => setShowPalette(false)}
          onSearchText={(query) => {
            setSearchSeed((prev) => ({ key: prev.key + 1, query }));
            setShowSearch(true);
          }}
        />
      )}

      {signatureCallback !== null && (
        <Suspense fallback={null}>
          <SignatureModal
            isOpen={true}
            onClose={() => setSignatureCallback(null)}
            onSave={handleSignatureSave}
          />
        </Suspense>
      )}

      {textInputRequest && (
        // key : chaque ouverture repart de sa valeur initiale
        <TextInputModal
          key={textInputRequest.seq}
          isOpen
          onClose={() => setTextInputRequest(null)}
          onSubmit={handleTextSubmit}
          {...textInputRequest.options}
        />
      )}

      {activeModal === 'merge' && (
        <MergeModal
          isProcessing={isConverting}
          onClose={() => setActiveModal(null)}
          onMerge={handleMerge}
        />
      )}

      {activeModal === 'split' && (
        <SplitModal
          numPages={state.numPages}
          onClose={() => setActiveModal(null)}
          onSplit={handleSplit}
        />
      )}

      {activeModal === 'password' && (
        <PasswordModal
          onClose={() => setActiveModal(null)}
          onProtect={handlePasswordProtect}
        />
      )}

      {activeModal === 'watermark' && (
        <WatermarkModal
          onClose={() => setActiveModal(null)}
          onApply={handleWatermark}
        />
      )}

      <OcrResultModal text={ocrResult} onClose={() => setOcrResult(null)} />

      <SearchBar
        key={searchSeed.key}
        initialQuery={searchSeed.query}
        pdfBytes={state.pdfBytes}
        numPages={state.numPages}
        onNavigateToPage={setCurrentPage}
        isOpen={showSearch}
        onClose={() => setShowSearch(false)}
      />

      <PreviewModal
        isOpen={activeModal === 'preview'}
        pdfBytes={state.pdfBytes}
        pdfUrl={state.pdfUrl}
        getFreshBytes={getFreshBytes}
        currentPage={state.currentPage}
        annotations={state.annotations}
        textColor={textColor}
        fontSize={fontSize}
        fontFamily={fontFamily}
        stampType={stampType}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
