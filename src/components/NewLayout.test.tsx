import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ToolRail } from './ToolRail';
import { findTool, TOOL_GROUPS } from './toolGroups';
import { StatusBar } from './StatusBar';
import { CommandPalette, type PaletteCommand } from './CommandPalette';
import { Inspector } from './Inspector';
import type { Annotation } from '../types';

describe('ToolRail', () => {
  it('affiche tous les outils, groupés, et marque l’outil actif', () => {
    render(<ToolRail activeTool="text" onSelectTool={vi.fn()} disabled={false} />);
    for (const group of TOOL_GROUPS) {
      expect(screen.getByText(group.name)).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Texte' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Sélection' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('sélectionne un outil au clic', () => {
    const onSelectTool = vi.fn();
    render(<ToolRail activeTool="select" onSelectTool={onSelectTool} disabled={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Caviardage' }));
    expect(onSelectTool).toHaveBeenCalledWith('redact');
  });

  it('désactive les outils sans document', () => {
    render(<ToolRail activeTool="select" onSelectTool={vi.fn()} disabled={true} />);
    expect(screen.getByRole('button', { name: 'Texte' })).toBeDisabled();
  });
});

describe('findTool', () => {
  it('retrouve un outil du rail et gère le recadrage hors rail', () => {
    expect(findTool('stamp').label).toBe('Tampon');
    expect(findTool('crop').label).toBe('Recadrage');
  });
});

describe('StatusBar', () => {
  const base = { currentPage: 1, numPages: 8, scale: 1, onPageChange: vi.fn(), onScaleChange: vi.fn() };

  it('affiche la page courante (1-indexée) et le zoom', () => {
    render(<StatusBar {...base} />);
    expect(screen.getByLabelText('Aller à la page')).toHaveValue(2);
    expect(screen.getByText('100 %')).toBeInTheDocument();
  });

  it('navigue et zoome', () => {
    const onPageChange = vi.fn();
    const onScaleChange = vi.fn();
    render(<StatusBar {...base} onPageChange={onPageChange} onScaleChange={onScaleChange} />);
    fireEvent.click(screen.getByLabelText('Page suivante'));
    expect(onPageChange).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByLabelText('Zoomer'));
    expect(onScaleChange).toHaveBeenCalledWith(1.25);
  });

  it('va à la page saisie à la validation', () => {
    const onPageChange = vi.fn();
    render(<StatusBar {...base} onPageChange={onPageChange} />);
    const input = screen.getByLabelText('Aller à la page');
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.blur(input);
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it('ignore une page hors limites', () => {
    const onPageChange = vi.fn();
    render(<StatusBar {...base} onPageChange={onPageChange} />);
    const input = screen.getByLabelText('Aller à la page');
    fireEvent.change(input, { target: { value: '42' } });
    fireEvent.blur(input);
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

describe('CommandPalette', () => {
  function setup() {
    const compress = vi.fn();
    const ocr = vi.fn();
    const commands: PaletteCommand[] = [
      { id: 'c', label: 'Compresser le PDF', group: 'Outils', run: compress },
      { id: 'o', label: 'Reconnaissance OCR', group: 'Outils', run: ocr },
    ];
    const onClose = vi.fn();
    const onSearchText = vi.fn();
    render(<CommandPalette commands={commands} onClose={onClose} onSearchText={onSearchText} />);
    return { compress, ocr, onClose, onSearchText, input: screen.getByLabelText('Commande') };
  }

  it('filtre sans tenir compte des accents ni de la casse', () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: 'reconnaissance' } });
    expect(screen.getByText('Reconnaissance OCR')).toBeInTheDocument();
    expect(screen.queryByText('Compresser le PDF')).toBeNull();
  });

  it('propose de chercher la saisie dans le document en premier', () => {
    const { input, onSearchText, onClose } = setup();
    fireEvent.change(input, { target: { value: 'contrat' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onClose).toHaveBeenCalled();
    expect(onSearchText).toHaveBeenCalledWith('contrat');
  });

  it('lance la commande choisie au clavier', () => {
    const { input, ocr } = setup();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(ocr).toHaveBeenCalled();
  });

  it('se ferme avec Échap', () => {
    const { input, onClose, compress } = setup();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
    expect(compress).not.toHaveBeenCalled();
  });
});

describe('Inspector', () => {
  const base = {
    onUpdate: vi.fn(),
    onDuplicate: vi.fn(),
    onDelete: vi.fn(),
    textColor: '#000000',
    onTextColorChange: vi.fn(),
    fontSize: 14,
    onFontSizeChange: vi.fn(),
    fontFamily: 'Helvetica' as const,
    onFontFamilyChange: vi.fn(),
    stampType: 'approved',
    onStampTypeChange: vi.fn(),
  };

  it('sans sélection, montre l’outil, sa consigne et ses réglages', () => {
    render(<Inspector {...base} activeTool="text" selected={null} />);
    expect(screen.getByText('Texte')).toBeInTheDocument();
    expect(screen.getByText(findTool('text').hint)).toBeInTheDocument();
    expect(screen.getByLabelText('Police', { exact: false })).toBeInTheDocument();
  });

  it('avec une sélection, permet de dupliquer, supprimer et redimensionner', () => {
    const onDuplicate = vi.fn();
    const onDelete = vi.fn();
    const onUpdate = vi.fn();
    const stamp: Annotation = { id: 'a1', type: 'stamp', page: 0, x: 10, y: 10, width: 120, height: 40, stampType: 'approved' };
    render(
      <Inspector {...base} activeTool="select" selected={stamp} onDuplicate={onDuplicate} onDelete={onDelete} onUpdate={onUpdate} />
    );
    expect(screen.getByText('Tampon')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dupliquer' }));
    expect(onDuplicate).toHaveBeenCalledWith(stamp);
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onDelete).toHaveBeenCalledWith('a1');

    const width = screen.getByLabelText('Largeur');
    fireEvent.change(width, { target: { value: '200' } });
    fireEvent.blur(width);
    expect(onUpdate).toHaveBeenCalledWith('a1', { width: 200 });

    fireEvent.change(screen.getByLabelText('Type de tampon', { exact: false }), { target: { value: 'urgent' } });
    expect(onUpdate).toHaveBeenCalledWith('a1', { stampType: 'urgent' });
  });
});
