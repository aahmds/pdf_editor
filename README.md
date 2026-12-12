# PDF Editor Pro

> **This project is an AI coding experiment / functional lab.** Built entirely through AI-assisted coding (Claude Code) to explore the capabilities of AI-driven development. It is a working application, not a production product.

A full-featured, modern PDF editor that runs entirely in the browser. No files are uploaded to any server — all processing happens client-side.

**Live:** https://pdf.tutoriel.be · **Current version:** 1.1.0 — see [CHANGELOG.md](CHANGELOG.md)

## Features

**Document Editing**
- Add text with font selection (Helvetica, Times, Courier), size, and color
- Insert handwritten signatures (drawn on canvas) with a saved signature library
- Add checkboxes and form fields
- Freehand drawing, highlighting, sticky notes, stamps and images
- Redaction (mask sensitive areas)
- Annotation system with a dedicated side panel

**File Handling**
- Import via drag & drop or file picker
- Supported formats: PDF, Images (PNG, JPG, WEBP), Documents (TXT, DOCX)
- Automatic conversion of non-PDF formats to PDF on import

**PDF Operations**
- Merge multiple PDF / image / document files
- Split a PDF (extract a page range)
- Password protection
- Optical Character Recognition (OCR) via Tesseract.js
- Rotate, crop, compress, watermark, number pages
- Export pages as images (PNG / JPEG), print
- Preview before saving

**Interface**
- Top bar: file name, undo / redo, a single "Outils du document" menu and a "Télécharger le PDF" button
- Vertical tool rail grouped by intent (Annoter, Signer, Formulaire, Protéger)
- Contextual properties panel: active tool settings, or the selected annotation (size, colors, duplicate, delete) plus the annotation list
- Command palette (**⌘K**): every tool and command, accent-insensitive filter, text search in the document
- Status bar: page navigation, zoom, local-processing badge, app version
- Page thumbnails sidebar, dark / light theme, undo / redo, keyboard shortcuts
- Installable PWA, usable offline after a first visit (OCR excepted)

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 7** — bundler and dev server
- **pdf-lib** — client-side PDF manipulation and generation
- **pdfjs-dist 5.5** (PDF.js) — PDF page rendering and display (kept on 5.5: 5.6.83–6.2.107 are affected by CVE-2026-16633)
- **Tesseract.js** — Optical Character Recognition (OCR)
- **react-signature-canvas** — handwritten signature capture
- **mammoth.js** — DOCX file conversion
- **file-saver** — generated file download
- **Vitest** — 170+ unit tests
- **vite-plugin-pwa** — installable app, offline cache

## Project Structure

```
src/
├── main.tsx                          # Entry point
├── App.tsx                           # Root component
├── App.css / index.css               # Design system (CSS tokens, dark/light themes)
├── components/
│   ├── Editor.tsx                    # Main editor component (layout + handlers)
│   ├── TopBar.tsx                    # Top bar (file, undo/redo, document menu, download)
│   ├── ToolRail.tsx / toolGroups.ts  # Vertical tool rail and tool definitions
│   ├── Inspector.tsx                 # Contextual properties panel
│   ├── StatusBar.tsx                 # Page navigation, zoom, version
│   ├── CommandPalette.tsx            # ⌘K command palette
│   ├── icons.tsx                     # SVG icon set
│   ├── MenuBar.tsx                   # Dropdown menu (used for "Outils du document")
│   ├── Toolbar.tsx                   # Legacy toolbar (no longer rendered)
│   ├── PdfViewer.tsx                 # PDF page display
│   ├── FileDropzone.tsx              # Drag & drop zone
│   ├── PageThumbnails.tsx            # Page thumbnails (sidebar)
│   ├── AnnotationPanel.tsx           # Annotation panel
│   ├── SearchBar.tsx                 # Document search
│   ├── SignatureModal.tsx            # Signature creation modal
│   ├── SignatureLibrary.tsx          # Saved signatures library
│   ├── TextInputModal.tsx            # Text input modal
│   ├── DrawingCanvas.tsx             # Freehand drawing canvas
│   └── modals/                       # Merge, split, password, watermark, OCR, preview
├── hooks/
│   └── usePdfEditor.ts              # Main hook (editor logic)
└── utils/
    ├── pdfUtils.ts                   # General PDF utilities
    ├── pdfOperations.ts              # Operations (merge, split, protect, OCR)
    ├── fileConverter.ts              # Format conversion (DOCX, images, TXT → PDF)
    ├── fileHistory.ts                # Recent files history
    └── signatureStorage.ts           # Local signature storage
```

## Installation

```bash
# Clone the repository
git clone https://github.com/aahmds/pdf_editor.git
cd pdf_editor

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`.

## Production Build

```bash
npm run build
```

Optimized files will be generated in the `dist/` folder.

## Tests

```bash
npm test
```

## Usage

1. Open the app in your browser
2. Drag & drop a file (PDF, image, or document) or click "Select a file"
3. Pick a tool in the left rail (text, signature, drawing…) and click on the page; adjust it in the properties panel on the right
4. Whole-document operations (merge, split, OCR, compress…) are in "Outils du document" or the ⌘K palette
5. Click "Télécharger le PDF" to download the modified PDF

## Deployment

Production runs as a Docker container (nginx unprivileged, read-only filesystem) behind Caddy:

```bash
# on the server, from the repository checkout
./docker/deploy.sh
```

The script pulls `main`, builds the image, replaces the container, checks `/healthz` and prints the deployed version (`git describe`). GitHub Actions (`.github/workflows/ci.yml`) only runs lint, tests and build on every push and pull request — deploy only when it is green.

## Versioning & releases

The project follows [semantic versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`). To publish a release:

1. Update the `version` in `package.json` (and `package-lock.json`) and move the `[Non publié]` entries of [CHANGELOG.md](CHANGELOG.md) under the new version
2. Commit, push, wait for CI to pass
3. Tag and publish: `git tag -a vX.Y.Z -m "vX.Y.Z" && git push origin vX.Y.Z`, then create the GitHub release from the changelog section
4. Deploy with `./docker/deploy.sh` — the image is also tagged `pdf-editor:vX.Y.Z`

The version is injected at build time (`__APP_VERSION__`) and shown in the app's status bar and "À propos" dialog.

## License

This project is licensed under the MIT License.
