import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

export interface QrCodeProps {
  value: string;
  /** Kantenlaenge in Millimetern — der Ausdruck rechnet in mm, nicht in Pixeln. */
  sizeMm: number;
  /**
   * Ruhezone in Modulen. Die Norm verlangt vier; darunter finden manche
   * Scanner den Code auf einem vollen Blatt nicht mehr.
   */
  quiet?: number;
}

/**
 * QR-Code als SVG. Bewusst kein Canvas: ein Vektor bleibt beim Drucken auch bei
 * 3 cm Kantenlaenge scharf, und der Browser muss nichts rastern.
 *
 * Fehlerkorrektur M ist der uebliche Kompromiss — genug Reserve fuer einen
 * Knick im Papier, ohne den Code unnoetig fein zu machen.
 */
export function QrCode({ value, sizeMm, quiet = 4 }: QrCodeProps) {
  const { path, span } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();

    // Ein einziger Pfad statt hunderter Rechtecke: das spart im Ausdruck
    // spuerbar Zeit, wenn 30 Codes auf einem Blatt liegen.
    let d = '';
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) d += `M${col + quiet} ${row + quiet}h1v1h-1z`;
      }
    }
    return { path: d, span: count + quiet * 2 };
  }, [value, quiet]);

  return (
    <svg
      width={`${sizeMm}mm`}
      height={`${sizeMm}mm`}
      viewBox={`0 0 ${span} ${span}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR-Code für ${value}`}
    >
      <rect width={span} height={span} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
}
