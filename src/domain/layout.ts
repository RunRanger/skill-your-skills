import { parentsOf } from './graph';
import type { SkillGraph } from './types';

export const NODE_WIDTH = 220;
export const NODE_HEIGHT = 108;
const COLUMN_GAP = 60;
const ROW_GAP = 90;

/**
 * Ebene eines Knotens = laengster Pfad von einer Wurzel. Steckt in einer
 * eigenen Funktion, weil der Druckbogen dieselbe Einteilung braucht, aber
 * eigene Abstaende setzt.
 */
export function ranksOf(graph: SkillGraph): Map<string, number> {
  const rank = new Map<string, number>();
  const visiting = new Set<string>();

  const rankOf = (id: string): number => {
    const cached = rank.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0; // Sicherheitsnetz gegen Zyklen
    visiting.add(id);
    const parents = parentsOf(graph, id);
    const value = parents.length ? Math.max(...parents.map(rankOf)) + 1 : 0;
    visiting.delete(id);
    rank.set(id, value);
    return value;
  };

  for (const node of graph.nodes) rankOf(node.id);
  return rank;
}

/**
 * Schlichtes Layered-Layout (Sugiyama-light): Rang = laengster Pfad von einer
 * Wurzel, danach ein paar Barycenter-Durchlaeufe, damit sich Kanten weniger
 * kreuzen. Reicht fuer Skill-Trees und braucht keine zusaetzliche Dependency.
 */
export function autoLayout(graph: SkillGraph): SkillGraph {
  if (!graph.nodes.length) return graph;

  const rank = ranksOf(graph);

  const layers: string[][] = [];
  for (const node of graph.nodes) {
    const r = rank.get(node.id)!;
    (layers[r] ??= []).push(node.id);
  }
  for (let i = 0; i < layers.length; i += 1) layers[i] ??= [];

  const order = new Map<string, number>();
  layers.forEach((layer) => layer.forEach((id, index) => order.set(id, index)));

  for (let pass = 0; pass < 4; pass += 1) {
    for (let r = 1; r < layers.length; r += 1) {
      const layer = layers[r];
      const barycenter = new Map<string, number>();
      layer.forEach((id, index) => {
        const parents = parentsOf(graph, id);
        const values = parents.map((p) => order.get(p) ?? 0);
        barycenter.set(id, values.length ? values.reduce((a, b) => a + b, 0) / values.length : index);
      });
      layer.sort((a, b) => (barycenter.get(a)! - barycenter.get(b)!));
      layer.forEach((id, index) => order.set(id, index));
    }
  }

  const widest = Math.max(...layers.map((l) => l.length));
  const positions = new Map<string, { x: number; y: number }>();
  layers.forEach((layer, r) => {
    const totalWidth = layer.length * (NODE_WIDTH + COLUMN_GAP);
    const maxWidth = widest * (NODE_WIDTH + COLUMN_GAP);
    const startX = (maxWidth - totalWidth) / 2;
    layer.forEach((id, index) => {
      positions.set(id, {
        x: Math.round(startX + index * (NODE_WIDTH + COLUMN_GAP)),
        y: r * (NODE_HEIGHT + ROW_GAP),
      });
    });
  });

  return {
    nodes: graph.nodes.map((n) => ({ ...n, position: positions.get(n.id) ?? n.position })),
    edges: graph.edges.map((e) => ({ ...e })),
  };
}
