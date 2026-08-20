import { ranksOf } from '../../domain/layout';
import type { SkillGraph, SkillNode } from '../../domain/types';

/**
 * Der Druckbogen uebernimmt die Anordnung vom Bildschirm bewusst nicht: dort
 * stehen die Reihen 198 Einheiten auseinander fuer 108 hohe Kaestchen, damit
 * sich gut ziehen laesst. Auf Papier ist das verschenkter Platz. Stattdessen
 * werden die Ebenen neu berechnet und eng gesetzt — die Reihenfolge innerhalb
 * einer Ebene bleibt aber die des Coaches, damit das Blatt aussieht wie der
 * Baum, den er kennt.
 */

export interface BoxSize {
  width: number;
  height: number;
}

export interface PlacedNode {
  node: SkillNode;
  x: number;
  y: number;
}

export interface PrintRow {
  top: number;
  bottom: number;
}

export interface TreeLayout {
  nodes: PlacedNode[];
  positionOf: Map<string, { x: number; y: number }>;
  rows: PrintRow[];
  width: number;
  height: number;
}

const COLUMN_GAP = 16;
/** Genug, dass die Verbindungslinie sichtbar bleibt. */
const ROW_GAP = 22;
const MARGIN = 16;

export function compactLayout(graph: SkillGraph, size: BoxSize): TreeLayout {
  if (!graph.nodes.length) {
    return {
      nodes: [],
      positionOf: new Map(),
      rows: [],
      width: size.width + 2 * MARGIN,
      height: size.height + 2 * MARGIN,
    };
  }

  const ranks = ranksOf(graph);
  const layers: SkillNode[][] = [];
  for (const node of graph.nodes) {
    const rank = ranks.get(node.id) ?? 0;
    (layers[rank] ??= []).push(node);
  }
  for (let i = 0; i < layers.length; i += 1) layers[i] ??= [];

  // Links-rechts-Reihenfolge wie im Editor — sonst wirkt der Ausdruck wie ein
  // fremder Baum.
  for (const layer of layers) {
    layer.sort(
      (a, b) =>
        a.position.x - b.position.x ||
        a.position.y - b.position.y ||
        a.title.localeCompare(b.title),
    );
  }

  const widest = Math.max(...layers.map((l) => l.length), 1);
  const contentWidth = widest * size.width + (widest - 1) * COLUMN_GAP;

  const nodes: PlacedNode[] = [];
  const positionOf = new Map<string, { x: number; y: number }>();
  const rows: PrintRow[] = [];

  layers.forEach((layer, rank) => {
    const rowWidth = layer.length * size.width + (layer.length - 1) * COLUMN_GAP;
    const startX = MARGIN + (contentWidth - rowWidth) / 2;
    const y = MARGIN + rank * (size.height + ROW_GAP);
    rows.push({ top: y, bottom: y + size.height });

    layer.forEach((node, index) => {
      const x = startX + index * (size.width + COLUMN_GAP);
      positionOf.set(node.id, { x, y });
      nodes.push({ node, x, y });
    });
  });

  return {
    nodes,
    positionOf,
    rows,
    width: contentWidth + 2 * MARGIN,
    height: layers.length * size.height + (layers.length - 1) * ROW_GAP + 2 * MARGIN,
  };
}
