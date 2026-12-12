import { PDFDocument, PDFHexString, PDFName, rgb, StandardFonts } from 'pdf-lib';
import { type Annotation, assertNever } from '../types';
import { TEXT_LINE_HEIGHT, TEXT_PAD_X, TEXT_PAD_Y, FIRST_BASELINE } from './fonts';

export async function applyAnnotations(
  pdfBytes: Uint8Array,
  annotations: Annotation[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const courier = await pdfDoc.embedFont(StandardFonts.Courier);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const timesRomanBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const courierBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  function getFont(family?: string, bold = false) {
    switch (family) {
      case 'TimesRoman': return bold ? timesRomanBold : timesRoman;
      case 'Courier': return bold ? courierBold : courier;
      default: return bold ? helveticaBold : helvetica;
    }
  }

  for (const annotation of annotations) {
    try {
      const page = pages[annotation.page];
      if (!page) {
        console.warn(`Page ${annotation.page} not found, skipping annotation`);
        continue;
      }

      const pageHeight = page.getHeight();

      switch (annotation.type) {
        case 'text': {
          // Même géométrie que l'affichage (marges, interligne, ligne de base)
          // ; les retours à la ligne « \n » sont gérés par lineHeight.
          const size = annotation.fontSize || 14;
          page.drawText(annotation.content || '', {
            x: annotation.x + TEXT_PAD_X,
            y: pageHeight - (annotation.y + TEXT_PAD_Y) - size * FIRST_BASELINE,
            size,
            lineHeight: size * TEXT_LINE_HEIGHT,
            font: getFont(annotation.fontFamily, annotation.bold),
            color: hexToRgb(annotation.fontColor || '#000000'),
          });
          break;
        }

        case 'signature':
        case 'drawing':
          if (annotation.content && annotation.content.startsWith('data:image')) {
            try {
              const imageBytes = base64ToBytes(annotation.content);
              const image = await pdfDoc.embedPng(imageBytes);
              page.drawImage(image, {
                x: annotation.x,
                y: pageHeight - annotation.y - annotation.height,
                width: annotation.width,
                height: annotation.height,
              });
            } catch (imgError) {
              console.error('Error embedding image:', imgError);
              // Try as JPEG if PNG fails
              try {
                const imageBytes = base64ToBytes(annotation.content);
                const image = await pdfDoc.embedJpg(imageBytes);
                page.drawImage(image, {
                  x: annotation.x,
                  y: pageHeight - annotation.y - annotation.height,
                  width: annotation.width,
                  height: annotation.height,
                });
              } catch (jpgError) {
                console.error('Error embedding as JPEG too:', jpgError);
              }
            }
          }
          break;

        case 'checkbox':
          if (annotation.checked) {
            // Draw a checkmark using a simple X pattern that works with standard fonts
            page.drawText('X', {
              x: annotation.x + 3,
              y: pageHeight - annotation.y - 12,
              size: 12,
              font: helvetica,
              color: rgb(0, 0, 0),
            });
          }
          break;

        case 'redact':
          page.drawRectangle({
            x: annotation.x,
            y: pageHeight - annotation.y - annotation.height,
            width: annotation.width,
            height: annotation.height,
            color: rgb(0, 0, 0),
          });
          break;

        case 'form-text': {
          // Vrai champ AcroForm éditable dans le PDF exporté (nom unique par id)
          const textField = pdfDoc.getForm().createTextField(`text-${annotation.id}`);
          textField.setText(annotation.content || '');
          textField.setFontSize(annotation.fontSize || 14);
          textField.addToPage(page, {
            x: annotation.x,
            y: pageHeight - annotation.y - annotation.height,
            width: annotation.width,
            height: annotation.height,
            font: getFont(annotation.fontFamily, annotation.bold),
            textColor: hexToRgb(annotation.fontColor || '#000000'),
            borderColor: rgb(0.6, 0.6, 0.6),
            borderWidth: 1,
            backgroundColor: rgb(1, 1, 1),
          });
          break;
        }

        case 'form-checkbox': {
          const checkBox = pdfDoc.getForm().createCheckBox(`checkbox-${annotation.id}`);
          checkBox.addToPage(page, {
            x: annotation.x,
            y: pageHeight - annotation.y - annotation.height,
            width: annotation.width,
            height: annotation.height,
            borderColor: rgb(0, 0, 0),
            borderWidth: 1,
            backgroundColor: rgb(1, 1, 1),
          });
          if (annotation.checked) {
            checkBox.check();
          }
          break;
        }

        case 'form-dropdown': {
          const dropdown = pdfDoc.getForm().createDropdown(`dropdown-${annotation.id}`);
          const options = annotation.options.filter((o) => o.length > 0);
          dropdown.addOptions(options.length > 0 ? options : [annotation.content || '']);
          if (annotation.content && options.includes(annotation.content)) {
            dropdown.select(annotation.content);
          }
          dropdown.setFontSize(annotation.fontSize || 12);
          dropdown.addToPage(page, {
            x: annotation.x,
            y: pageHeight - annotation.y - annotation.height,
            width: annotation.width,
            height: annotation.height,
            font: getFont(annotation.fontFamily),
            borderColor: rgb(0.6, 0.6, 0.6),
            borderWidth: 1,
            backgroundColor: rgb(1, 1, 1),
          });
          break;
        }

        case 'highlight':
          page.drawRectangle({
            x: annotation.x,
            y: pageHeight - annotation.y - annotation.height,
            width: annotation.width,
            height: annotation.height,
            color: hexToRgb(annotation.highlightColor || '#FFFF00'),
            opacity: 0.35,
          });
          break;

        case 'image':
          if (annotation.imageDataUrl && annotation.imageDataUrl.startsWith('data:image')) {
            try {
              const imgBytes = base64ToBytes(annotation.imageDataUrl);
              let img;
              if (annotation.imageDataUrl.includes('image/png')) {
                img = await pdfDoc.embedPng(imgBytes);
              } else {
                img = await pdfDoc.embedJpg(imgBytes);
              }
              page.drawImage(img, {
                x: annotation.x,
                y: pageHeight - annotation.y - annotation.height,
                width: annotation.width,
                height: annotation.height,
              });
            } catch (e) {
              console.error('Error embedding image annotation:', e);
            }
          }
          break;

        case 'stamp':
          {
            const stampTexts: Record<string, string> = {
              approved: 'APPROUVÉ',
              rejected: 'REJETÉ',
              urgent: 'URGENT',
              confidential: 'CONFIDENTIEL',
              draft: 'BROUILLON',
            };
            const stampColors: Record<string, ReturnType<typeof rgb>> = {
              approved: rgb(0, 0.6, 0),
              rejected: rgb(0.8, 0, 0),
              urgent: rgb(0.9, 0.4, 0),
              confidential: rgb(0.5, 0, 0.5),
              draft: rgb(0.5, 0.5, 0.5),
            };
            const stampText = stampTexts[annotation.stampType || 'draft'] || annotation.stampType || 'STAMP';
            const stampColor = stampColors[annotation.stampType || 'draft'] || rgb(0.5, 0.5, 0.5);
            // Draw border rectangle
            page.drawRectangle({
              x: annotation.x,
              y: pageHeight - annotation.y - annotation.height,
              width: annotation.width,
              height: annotation.height,
              borderColor: stampColor,
              borderWidth: 3,
              opacity: 0.8,
            });
            // Draw stamp text
            const stampFontSize = Math.min(annotation.width / (stampText.length * 0.6), annotation.height * 0.6);
            page.drawText(stampText, {
              x: annotation.x + 8,
              y: pageHeight - annotation.y - annotation.height + (annotation.height - stampFontSize) / 2,
              size: stampFontSize,
              font: helvetica,
              color: stampColor,
              opacity: 0.8,
            });
          }
          break;

        case 'sticky-note': {
          // Draw a small yellow square icon
          page.drawRectangle({
            x: annotation.x,
            y: pageHeight - annotation.y - 24,
            width: 24,
            height: 24,
            color: hexToRgb(annotation.stickyNoteColor || '#FFF176'),
            borderColor: rgb(0.8, 0.7, 0),
            borderWidth: 1,
          });
          // Draw note marker (standard font compatible)
          page.drawText('N', {
            x: annotation.x + 7,
            y: pageHeight - annotation.y - 18,
            size: 12,
            font: helvetica,
            color: rgb(0.5, 0.4, 0),
          });
          // Vraie annotation PDF « Text » pour que le contenu de la note survive
          // à l'export (popup dans Acrobat/Preview/navigateurs).
          const noteColor = hexToRgb(annotation.stickyNoteColor || '#FFF176');
          const noteRef = pdfDoc.context.register(
            pdfDoc.context.obj({
              Type: 'Annot',
              Subtype: 'Text',
              Rect: [
                annotation.x,
                pageHeight - annotation.y - 24,
                annotation.x + 24,
                pageHeight - annotation.y,
              ],
              Contents: PDFHexString.fromText(annotation.content || ''),
              Name: 'Comment',
              Open: false,
              C: [noteColor.red, noteColor.green, noteColor.blue],
              // Flag 4 (Print) : la note est conservée à l'impression
              F: 4,
            })
          );
          const existingAnnots = page.node.Annots();
          if (existingAnnots) {
            existingAnnots.push(noteRef);
          } else {
            page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([noteRef]));
          }
          break;
        }

        default:
          // Compile-time exhaustiveness: if a new annotation variant is added
          // to the union, TypeScript will error here until it's handled.
          assertNever(annotation);
      }
    } catch (annotationError) {
      console.error(`Error processing annotation ${annotation.id}:`, annotationError);
      // Continue with other annotations
    }
  }

  return await pdfDoc.save();
}

function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return rgb(0, 0, 0);
  return rgb(
    parseInt(result[1], 16) / 255,
    parseInt(result[2], 16) / 255,
    parseInt(result[3], 16) / 255
  );
}

function base64ToBytes(base64: string): Uint8Array {
  // Remove data URL prefix if present
  const base64Data = base64.replace(/^data:image\/\w+;base64,/, '');
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function downloadPdf(pdfBytes: Uint8Array, filename: string) {
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
