import type {
  Athlete,
  AthleteProgress,
  SkillEdge,
  SkillGraph,
  SkillNode,
  SkillRequest,
  SkillState,
} from './types';

export const emptyGraph = (): SkillGraph => ({ nodes: [], edges: [] });

export function parentsOf(graph: SkillGraph, nodeId: string): string[] {
  return graph.edges.filter((e) => e.target === nodeId).map((e) => e.source);
}

export function childrenOf(graph: SkillGraph, nodeId: string): string[] {
  return graph.edges.filter((e) => e.source === nodeId).map((e) => e.target);
}

/** Wurzeln = Startpunkte des Baums (keine eingehenden Kanten). */
export function rootsOf(graph: SkillGraph): SkillNode[] {
  const withParent = new Set(graph.edges.map((e) => e.target));
  return graph.nodes.filter((n) => !withParent.has(n.id));
}

/**
 * Ein Skill ist freigeschaltet, sobald alle direkten Vorgaenger bestaetigt sind.
 * Startpunkte sind immer offen.
 */
export function skillStates(
  graph: SkillGraph,
  completed: Record<string, string>,
  pendingNodeIds: Iterable<string> = [],
): Record<string, SkillState> {
  const pending = new Set(pendingNodeIds);
  const states: Record<string, SkillState> = {};
  for (const node of graph.nodes) {
    if (completed[node.id]) {
      states[node.id] = 'done';
      continue;
    }
    const parents = parentsOf(graph, node.id);
    const unlocked = parents.every((p) => Boolean(completed[p]));
    if (!unlocked) {
      states[node.id] = 'locked';
    } else {
      states[node.id] = pending.has(node.id) ? 'requested' : 'available';
    }
  }
  return states;
}

/** Alle 100 XP ein Level. Level 1 ist der Start, also 0–99 XP. */
export const XP_PER_LEVEL = 100;

/**
 * Das Level ergibt sich aus den XP, nicht aus der Anzahl Skills: ein schwerer
 * Skill kann mehrere Level auf einmal bringen, ein leichter unter Umstaenden
 * gar keins.
 */
export function levelForXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

export function computeProgress(
  athlete: Athlete,
  openRequests: SkillRequest[] = [],
): AthleteProgress {
  const pendingNodeIds = openRequests
    .filter((r) => r.athleteId === athlete.id && r.status === 'pending')
    .map((r) => r.nodeId);
  const states = skillStates(athlete.graph, athlete.completed, pendingNodeIds);
  const doneNodes = athlete.graph.nodes.filter((n) => Boolean(athlete.completed[n.id]));
  const xp = doneNodes.reduce((sum, n) => sum + (n.xp || 0), 0);
  return {
    level: levelForXp(xp),
    xp,
    xpIntoLevel: xp % XP_PER_LEVEL,
    xpForNextLevel: XP_PER_LEVEL,
    doneCount: doneNodes.length,
    totalCount: athlete.graph.nodes.length,
    states,
  };
}

/**
 * Alle XP, die in einem Baum ueberhaupt zu holen sind. Der Coach sieht damit
 * auf einen Blick, wie schwer ein Baum ist und welches Level am Ende steht.
 */
export function totalXp(graph: SkillGraph): number {
  return graph.nodes.reduce((sum, n) => sum + (n.xp || 0), 0);
}

export function edgeId(source: string, target: string): string {
  return `${source}->${target}`;
}

/** Verhindert Zyklen: existiert bereits ein Pfad von `from` nach `to`? */
export function hasPath(graph: SkillGraph, from: string, to: string): boolean {
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length) {
    const current = stack.pop()!;
    if (current === to) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    stack.push(...childrenOf(graph, current));
  }
  return false;
}

export function canConnect(graph: SkillGraph, source: string, target: string): boolean {
  if (source === target) return false;
  if (graph.edges.some((e) => e.source === source && e.target === target)) return false;
  return !hasPath(graph, target, source);
}

/** Alle Nachfolger inkl. Startknoten — Basis fuer "diesen Ast uebernehmen". */
export function collectBranch(graph: SkillGraph, rootId: string): Set<string> {
  const result = new Set<string>();
  const stack = [rootId];
  while (stack.length) {
    const current = stack.pop()!;
    if (result.has(current)) continue;
    result.add(current);
    stack.push(...childrenOf(graph, current));
  }
  return result;
}

export function subgraph(graph: SkillGraph, nodeIds: Set<string>): SkillGraph {
  return {
    nodes: graph.nodes.filter((n) => nodeIds.has(n.id)).map((n) => ({ ...n })),
    edges: graph.edges
      .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target))
      .map((e) => ({ ...e })),
  };
}

/**
 * Haengt einen Teilgraph an einen bestehenden Graph an. IDs werden neu vergeben,
 * damit derselbe Ast mehrfach (auch aus mehreren Templates) landen kann.
 */
export function mergeGraph(
  target: SkillGraph,
  incoming: SkillGraph,
  options: { offset?: { x: number; y: number }; newId: () => string } = { newId: () => crypto.randomUUID() },
): SkillGraph {
  const offset = options.offset ?? { x: 0, y: 0 };
  const idMap = new Map<string, string>();
  for (const node of incoming.nodes) idMap.set(node.id, options.newId());

  const nodes: SkillNode[] = incoming.nodes.map((n) => ({
    ...n,
    id: idMap.get(n.id)!,
    position: { x: n.position.x + offset.x, y: n.position.y + offset.y },
  }));
  const edges: SkillEdge[] = incoming.edges.map((e) => {
    const source = idMap.get(e.source)!;
    const target = idMap.get(e.target)!;
    return { id: edgeId(source, target), source, target };
  });

  return {
    nodes: [...target.nodes, ...nodes],
    edges: [...target.edges, ...edges],
  };
}

export function removeNode(graph: SkillGraph, nodeId: string): SkillGraph {
  return {
    nodes: graph.nodes.filter((n) => n.id !== nodeId),
    edges: graph.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
  };
}

export function boundingBox(graph: SkillGraph) {
  if (!graph.nodes.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  const xs = graph.nodes.map((n) => n.position.x);
  const ys = graph.nodes.map((n) => n.position.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}
