import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { InlineTextEditor, type InlineTextStyle } from './InlineTextEditor';
import { TextInputModal } from './TextInputModal';
import { PdfViewer } from './PdfViewer';
import type { Annotation, Tool } from '../types';

// pdf.js n'est pas utilisé ici (pas de document chargé)
vi.mock('../utils/pdfWorker', () => ({ pdfjsLib: { getDocument: vi.fn() } }));

const STYLE: InlineTextStyle = { fontFamily: 'Helvetica', fontSize: 14, fontColor: '#000000', bold: false };

function renderEditor(overrides: Partial<React.ComponentProps<typeof InlineTextEditor>> = {}) {
  const onCommit = vi.fn();
  const onCancel = vi.fn();
  render(
    <InlineTextEditor
      x={10}
      y={20}
      scale={1}
      initialContent=""
      initialStyle={STYLE}
      showFormatting
      placeholder="Tapez votre texte"
      onCommit={onCommit}
      onCancel={onCancel}
      {...overrides}
    />
  );
  return { onCommit, onCancel, input: screen.getByRole('textbox', { name: 'Tapez votre texte' }) };
}

describe('InlineTextEditor', () => {
  it('prend le focus et valide avec Entrée, en gardant la mise en forme', () => {
    const { onCommit, input } = renderEditor();
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: 'Fait à Bruxelles' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gras' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Taille' }), { target: { value: '24' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0][0]).toMatchObject({
      content: 'Fait à Bruxelles',
      bold: true,
      fontSize: 24,
      fontFamily: 'Helvetica',
    });
  });

  it('Maj+Entrée ne valide pas (nouvelle ligne)', () => {
    const { onCommit, input } = renderEditor();
    fireEvent.change(input, { target: { value: 'ligne 1' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('Échap annule', () => {
    const { onCommit, onCancel, input } = renderEditor({ initialContent: 'existant' });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('un texte vide est annulé au lieu d’être ajouté', () => {
    const { onCommit, onCancel, input } = renderEditor();
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('cliquer ailleurs valide, une seule fois', async () => {
    const { onCommit, input } = renderEditor();
    fireEvent.change(input, { target: { value: 'Bonjour' } });
    act(() => input.blur());
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1));
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it('passer à la barre de mise en forme ne valide pas', async () => {
    const { onCommit, input } = renderEditor();
    fireEvent.change(input, { target: { value: 'Bonjour' } });
    act(() => screen.getByRole('combobox', { name: 'Taille' }).focus());
    await act(() => new Promise((r) => setTimeout(r, 10)));
    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe('TextInputModal', () => {
  it('affiche le titre et la valeur initiale fournis', () => {
    const onSubmit = vi.fn();
    render(
      <TextInputModal
        isOpen
        onClose={vi.fn()}
        onSubmit={onSubmit}
        title="Modifier la note"
        initialValue="À relire"
        submitLabel="Enregistrer"
      />
    );
    expect(screen.getByRole('dialog', { name: 'Modifier la note' })).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('À relire');
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(onSubmit).toHaveBeenCalledWith('À relire');
  });

  it('garde « Ajouter du texte » par défaut', () => {
    render(<TextInputModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Ajouter du texte' })).toBeInTheDocument();
  });
});

describe('PdfViewer — outil Texte', () => {
  const existing: Annotation = {
    id: 'a1',
    type: 'text',
    page: 0,
    x: 50,
    y: 60,
    width: 100,
    height: 20,
    content: 'Texte déjà posé',
    fontSize: 14,
    fontColor: '#000000',
    fontFamily: 'Helvetica',
  };

  function renderViewer(activeTool: Tool, annotations: Annotation[] = []) {
    const props = {
      onAddAnnotation: vi.fn(() => 'new'),
      onUpdateAnnotation: vi.fn(),
      onOpenTextInput: vi.fn(),
    };
    const { container } = render(
      <PdfViewer
        pdfBytes={null}
        getFreshBytes={() => null}
        currentPage={0}
        scale={1}
        annotations={annotations}
        activeTool={activeTool}
        onDeleteAnnotation={vi.fn()}
        onOpenSignature={vi.fn()}
        textColor="#000000"
        fontSize={14}
        fontFamily="Helvetica"
        selectedAnnotationId={null}
        onSelectionChange={vi.fn()}
        {...props}
      />
    );
    const page = container.querySelector('.pdf-page-wrapper') as HTMLElement;
    return { ...props, page };
  }

  it('un clic sur la page ouvre la saisie directe, sans fenêtre', () => {
    const { page, onOpenTextInput, onAddAnnotation } = renderViewer('text');
    fireEvent.mouseDown(page);
    fireEvent.click(page);
    const input = screen.getByRole('textbox', { name: 'Tapez votre texte' });
    expect(onOpenTextInput).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: 'Nouveau' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onAddAnnotation).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'text', content: 'Nouveau', bold: false })
    );
  });

  it('un reclic sur un texte existant le modifie au lieu d’écrire par-dessus', () => {
    const { onAddAnnotation, onUpdateAnnotation } = renderViewer('text', [existing]);
    fireEvent.click(screen.getByText('Texte déjà posé'));
    const input = screen.getByRole('textbox', { name: 'Tapez votre texte' });
    expect(input).toHaveValue('Texte déjà posé');
    expect((input as HTMLTextAreaElement).selectionStart).toBe('Texte déjà posé'.length);
    // L'original est masqué pendant la modification (pas de doublon visible)
    expect(screen.queryByText('Texte déjà posé', { selector: 'div' })).toBeNull();
    fireEvent.change(input, { target: { value: 'Texte corrigé' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onUpdateAnnotation).toHaveBeenCalledWith('a1', expect.objectContaining({ content: 'Texte corrigé' }));
    expect(onAddAnnotation).not.toHaveBeenCalled();
  });

  it('le clic qui termine une saisie n’ouvre pas un second cadre', async () => {
    const { page, onAddAnnotation } = renderViewer('text');
    fireEvent.mouseDown(page);
    fireEvent.click(page);
    const input = screen.getByRole('textbox', { name: 'Tapez votre texte' });
    fireEvent.change(input, { target: { value: 'Premier' } });
    // Clic ailleurs : mousedown, perte de focus (validation), puis click
    fireEvent.mouseDown(page);
    act(() => input.blur());
    fireEvent.click(page);
    await waitFor(() => expect(onAddAnnotation).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('textbox', { name: 'Tapez votre texte' })).toBeNull();
  });

  it('double-clic sur un texte avec l’outil sélection : modification', () => {
    renderViewer('select', [existing]);
    fireEvent.doubleClick(screen.getByText('Texte déjà posé'));
    expect(screen.getByRole('textbox', { name: 'Tapez votre texte' })).toHaveValue('Texte déjà posé');
  });

  it('un reclic sur une note existante rouvre sa fenêtre pré-remplie', () => {
    const note: Annotation = {
      id: 'n1', type: 'sticky-note', page: 0, x: 10, y: 10, width: 24, height: 24,
      content: 'À relire', stickyNoteColor: '#FFF176',
    };
    const { onOpenTextInput, onAddAnnotation } = renderViewer('sticky-note', [note]);
    fireEvent.click(screen.getByTitle('À relire'));
    expect(onOpenTextInput).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ title: 'Modifier la note', initialValue: 'À relire' })
    );
    expect(onAddAnnotation).not.toHaveBeenCalled();
  });
});
