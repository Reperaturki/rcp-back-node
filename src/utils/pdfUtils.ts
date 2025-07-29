import PDFDocument from 'pdfkit';

export function drawJustifiedRow(
  doc: PDFKit.PDFDocument,
  leftText: string,
  rightText: string,
  fontSize: number = 10
) {
  // Ustaw czcionkę i jej rozmiar
  doc.fontSize(fontSize);

  // Zachowaj bieżącą pozycję Y
  const y = doc.y;

  // Lewy tekst (przy lewym marginesie)
  doc.text(leftText, doc.page.margins.left, y);

  // Oblicz pozycję X dla prawego tekstu
  const rightTextWidth = doc.widthOfString(rightText);
  const pageWidth = doc.page.width;
  const rightX = pageWidth - doc.page.margins.right - rightTextWidth;

  // Prawy tekst (wyrównany do prawej)
  doc.text(rightText, rightX, y);
  doc.x = doc.page.margins.left;
}

export function drawDivider(
  doc: PDFKit.PDFDocument,
  yOffset: number = 5,
  options?: {
    color?: string;
    width?: number;
  }
) {
  const { left, right } = doc.page.margins;
  const xStart = left;
  const xEnd = doc.page.width - right;

  // Przesuń się w dół przed linią
  doc.y += yOffset;

  const y = doc.y;

  // Rysuj linię
  doc
    .moveTo(xStart, y)
    .lineTo(xEnd, y)
    .strokeColor(options?.color || '#aaa')
    .lineWidth(options?.width || 1)
    .stroke();

  // Przesuń się w dół po linii
  doc.y += yOffset;
}
