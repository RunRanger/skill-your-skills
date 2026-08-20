import type { SkillGraph } from '../../domain/types';
import { compactLayout, type BoxSize, type PrintRow, type TreeLayout } from './treeLayout';

/** A4 abzueglich 12 mm Rand ringsum. */
const PAGE = {
  portrait: { width: 186, height: 273 },
  landscape: { width: 273, height: 186 },
} as const;

/** Platz fuer die Kopfzeile, die auf jedem Blatt wiederholt wird. */
const HEADER_MM = 18;

const MM_PER_PT = 0.3528;

/**
 * Zwei Ausfuehrungen desselben Bogens. `compact` ist der Regelfall: eine Zeile
 * je Skill, damit auch groessere Baeume auf ein Blatt gehen. `detailed` nimmt
 * die Kriterien dazu und braucht entsprechend mehr Platz.
 */
export type SheetVariant = 'compact' | 'detailed';

export const BOX: Record<SheetVariant, BoxSize> = {
  compact: { width: 200, height: 40 },
  detailed: { width: 220, height: 86 },
};

export const TITLE_UNITS: Record<SheetVariant, number> = { compact: 10.5, detailed: 11 };
export const CRITERIA_UNITS = 8;

/** Darunter wird der Ausdruck unangenehm zu lesen. */
export const MIN_TITLE_PT = 7;
/** Sonst wird ein Baum mit drei Skills zum Plakat. */
const MAX_TITLE_PT = 16;

/** Ein waagerechter Ausschnitt des Baums, in Layout-Koordinaten. */
export interface SheetBand {
  top: number;
  height: number;
}

export interface SheetPlan {
  layout: TreeLayout;
  size: BoxSize;
  variant: SheetVariant;
  landscape: boolean;
  /** Eine pro Blatt — zusammen ergeben sie den ganzen Baum. */
  bands: SheetBand[];
  /** Millimeter pro Layout-Einheit auf dem Papier. */
  scale: number;
  /** Ungefaehre Titelgroesse auf dem Papier, fuer den Hinweis in der Vorschau. */
  titlePt: number;
}

/**
 * Verteilt die Reihen auf Blaetter und schneidet mittig in der Luecke zur
 * naechsten Reihe — so wird nie ein Kaestchen zerschnitten.
 */
function packBands(rows: PrintRow[], layout: TreeLayout, maxHeight: number): SheetBand[] {
  if (!rows.length) return [{ top: 0, height: layout.height }];

  const bands: SheetBand[] = [];
  let top = 0;
  let index = 0;

  while (index < rows.length) {
    // Mindestens eine Reihe pro Blatt, auch wenn sie allein schon zu hoch waere.
    let bottom = rows[index].bottom;
    index += 1;
    while (index < rows.length && rows[index].bottom - top <= maxHeight) {
      bottom = rows[index].bottom;
      index += 1;
    }
    const cut = index < rows.length ? (bottom + rows[index].top) / 2 : layout.height;
    bands.push({ top, height: cut - top });
    top = cut;
  }
  return bands;
}

function planFor(graph: SkillGraph, variant: SheetVariant, landscape: boolean): SheetPlan {
  const size = BOX[variant];
  const layout = compactLayout(graph, size);
  const page = landscape ? PAGE.landscape : PAGE.portrait;
  const usableHeight = page.height - HEADER_MM;
  const maxScale = (MAX_TITLE_PT * MM_PER_PT) / TITLE_UNITS[variant];

  // Erst versuchen, alles auf ein Blatt zu bekommen: in beide Richtungen
  // einpassen statt nur in die Breite.
  const onePageScale = Math.min(
    Math.min(page.width / layout.width, usableHeight / layout.height),
    maxScale,
  );
  const onePageTitlePt = (TITLE_UNITS[variant] * onePageScale) / MM_PER_PT;

  if (onePageTitlePt >= MIN_TITLE_PT) {
    return {
      layout,
      size,
      variant,
      landscape,
      bands: [{ top: 0, height: layout.height }],
      scale: onePageScale,
      titlePt: onePageTitlePt,
    };
  }

  // Ein Blatt waere nicht mehr zu entziffern: auf Blattbreite skalieren und den
  // Rest auf weitere Blaetter geben.
  const scale = Math.min(page.width / layout.width, maxScale);
  return {
    layout,
    size,
    variant,
    landscape,
    bands: packBands(layout.rows, layout, usableHeight / scale),
    scale,
    titlePt: (TITLE_UNITS[variant] * scale) / MM_PER_PT,
  };
}

/**
 * Hochformat hat Vorrang — Skill-Trees ziehen sich meist in die Hoehe. Aber nur,
 * solange es auf ein Blatt passt *und* lesbar bleibt: ein breiter Baum wird
 * hochkant zwar auch ein Blatt, dann aber in Miniaturschrift. Dafuer lohnt der
 * Wechsel ins Querformat.
 */
export function planSheet(graph: SkillGraph, variant: SheetVariant): SheetPlan {
  const portrait = planFor(graph, variant, false);
  const landscape = planFor(graph, variant, true);
  const fits = (plan: SheetPlan) => plan.bands.length === 1 && plan.titlePt >= MIN_TITLE_PT;

  if (fits(portrait)) return portrait;
  if (fits(landscape)) return landscape;

  // Nichts passt sauber: erst wenige Blaetter, dann groessere Schrift.
  return [portrait, landscape].sort(
    (a, b) => a.bands.length - b.bands.length || b.titlePt - a.titlePt,
  )[0];
}

/**
 * Wie viele Zeichen passen in eine Zeile? SVG bricht Text nicht selbst um, also
 * wird geschaetzt: bei serifenlosen Schriften ist ein Zeichen im Mittel gut halb
 * so breit wie hoch.
 */
export function charsPerLine(widthPx: number, fontSize: number): number {
  return Math.max(1, Math.floor(widthPx / (fontSize * 0.52)));
}

/**
 * Bricht Text auf `maxLines` Zeilen um und kuerzt den Rest mit Auslassungszeichen.
 * Ein einzelnes ueberlanges Wort wird hart getrennt, damit nichts aus dem
 * Kaestchen laeuft.
 */
export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean || maxLines < 1) return [];

  const lines: string[] = [];
  let current = '';

  for (const word of clean.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    while (current.length > maxChars) {
      lines.push(current.slice(0, maxChars));
      current = current.slice(maxChars);
    }
  }
  if (current) lines.push(current);

  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
  return kept;
}

export const printDate = (): string =>
  new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
