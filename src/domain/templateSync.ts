import { collectBranch, edgeId, parentsOf } from './graph';
import type { SkillGraph, SkillNode, SkillOrigin, SkillTemplate } from './types';

/**
 * Kopplung zwischen Template und Athletenbaum.
 *
 * Ein uebernommener Skill behaelt beim Athleten eine eigene lokale ID — nur so
 * bleiben `completed`, Anfragen und Empfehlungen stabil, wenn sich das Template
 * aendert. Die Verbindung laeuft stattdessen ueber `node.origin`
 * (Template + Skill-ID im Template). Daraus folgt beides, was gefordert war:
 * derselbe Ast laesst sich nicht zweimal importieren, und beim Speichern eines
 * Templates ist eindeutig, welcher Skill beim Athleten gemeint ist.
 */

export function originKey(origin: SkillOrigin): string {
  return `${origin.templateId}::${origin.nodeId}`;
}

/** Herkunfts-Schluessel -> lokaler Skill. Basis fuer Import und Abgleich. */
export function originIndex(graph: SkillGraph): Map<string, SkillNode> {
  const map = new Map<string, SkillNode>();
  for (const node of graph.nodes) {
    if (node.origin) map.set(originKey(node.origin), node);
  }
  return map;
}

/** Felder, die das Template vorgibt — die Position gehoert bewusst nicht dazu. */
const OWNED_FIELDS = ['title', 'description', 'criteria', 'emoji', 'xp'] as const;

type OwnedField = (typeof OWNED_FIELDS)[number];

export function templateFieldsOf(node: SkillNode): Pick<SkillNode, OwnedField> {
  return {
    title: node.title,
    description: node.description,
    criteria: node.criteria,
    emoji: node.emoji,
    xp: node.xp,
  };
}

/** Weicht der Skill inhaltlich vom Template ab? Position bleibt aussen vor. */
export function differsFromTemplate(local: SkillNode, source: SkillNode): boolean {
  return OWNED_FIELDS.some((field) => local[field] !== source[field]);
}

/**
 * Erweitert eine Auswahl auf ganze Aeste: wer einen Skill waehlt, bekommt alle
 * Unterskills mit. Ein halber Ast ergaebe beim Abgleich keinen sinnvollen
 * Zustand — ein neuer Unterskill im Template wuesste dann nicht, wo er hin soll.
 */
export function expandToBranches(graph: SkillGraph, rootIds: Iterable<string>): Set<string> {
  const result = new Set<string>();
  for (const id of rootIds) {
    for (const member of collectBranch(graph, id)) result.add(member);
  }
  return result;
}

export interface ImportResult {
  graph: SkillGraph;
  /** Neu dazugekommen. */
  added: number;
  /** Aus demselben Template schon vorhanden und deshalb uebersprungen. */
  skipped: number;
}

/**
 * Uebernimmt Aeste eines Templates in einen Baum. Skills, die aus demselben
 * Template schon da sind, werden nicht erneut angelegt — neue Kanten haengen
 * sich stattdessen an das vorhandene Exemplar.
 */
export function importFromTemplate(
  target: SkillGraph,
  template: SkillTemplate,
  selectedIds: Iterable<string>,
  options: { offset?: { x: number; y: number }; newId: () => string },
): ImportResult {
  const ids = expandToBranches(template.graph, selectedIds);
  const offset = options.offset ?? { x: 0, y: 0 };
  const existing = originIndex(target);

  /** Template-ID -> lokale ID, egal ob eben angelegt oder schon vorhanden. */
  const localIds = new Map<string, string>();
  const nodes: SkillNode[] = [];
  let skipped = 0;

  for (const source of template.graph.nodes) {
    if (!ids.has(source.id)) continue;
    const present = existing.get(originKey({ templateId: template.id, nodeId: source.id }));
    if (present) {
      localIds.set(source.id, present.id);
      skipped += 1;
      continue;
    }
    const id = options.newId();
    localIds.set(source.id, id);
    nodes.push({
      ...source,
      id,
      position: { x: source.position.x + offset.x, y: source.position.y + offset.y },
      origin: { templateId: template.id, nodeId: source.id },
      detached: false,
    });
  }

  const edges = [...target.edges];
  const seen = new Set(edges.map((e) => e.id));
  for (const edge of template.graph.edges) {
    const source = localIds.get(edge.source);
    const targetId = localIds.get(edge.target);
    if (!source || !targetId) continue;
    const id = edgeId(source, targetId);
    if (seen.has(id)) continue;
    seen.add(id);
    edges.push({ id, source, target: targetId });
  }

  return { graph: { nodes: [...target.nodes, ...nodes], edges }, added: nodes.length, skipped };
}

export interface SyncReport {
  graph: SkillGraph;
  /** Neue Unterskills, die unter einem uebernommenen Skill dazugekommen sind. */
  added: number;
  /** Inhaltlich nachgezogen. */
  updated: number;
  /** Im Template geloescht und hier mit entfernt. */
  removed: number;
  /**
   * Im Template geloescht, aber bereits bestaetigt: bleibt stehen und wird nur
   * geloest, damit dem Athleten keine verdienten XP abhandenkommen.
   */
  keptDetached: number;
}

export function isEmptySync(report: SyncReport): boolean {
  return !report.added && !report.updated && !report.removed && !report.keptDetached;
}

/**
 * Zieht Aenderungen eines Templates in einen Athletenbaum nach.
 *
 * Beruehrt wird ausschliesslich, was aus genau diesem Template stammt und noch
 * gekoppelt ist. Hat der Athlet nur einen Ast uebernommen, aendert sich auch
 * nur dieser Ast; eigene Skills, geloeste Skills und alle Positionen bleiben
 * unangetastet.
 */
export function syncFromTemplate(
  graph: SkillGraph,
  template: SkillTemplate,
  completed: Record<string, string> = {},
  newId: () => string = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20),
): SyncReport {
  const sourceById = new Map(template.graph.nodes.map((n) => [n.id, n]));
  const isCoupled = (node: SkillNode) =>
    Boolean(node.origin && node.origin.templateId === template.id && !node.detached);

  let updated = 0;
  let removed = 0;
  let keptDetached = 0;

  const nodes: SkillNode[] = [];
  const dropped = new Set<string>();

  for (const node of graph.nodes) {
    if (!isCoupled(node)) {
      nodes.push(node);
      continue;
    }
    const source = sourceById.get(node.origin!.nodeId);
    if (!source) {
      // Im Template geloescht. Bestaetigte Skills bleiben stehen — sonst faellt
      // der Athlet im Level zurueck —, verlieren aber die Kopplung.
      if (completed[node.id]) {
        nodes.push({ ...node, detached: true });
        keptDetached += 1;
      } else {
        dropped.add(node.id);
        removed += 1;
      }
      continue;
    }
    if (differsFromTemplate(node, source)) {
      nodes.push({ ...node, ...templateFieldsOf(source) });
      updated += 1;
    } else {
      nodes.push(node);
    }
  }

  const pruned: SkillGraph = {
    nodes,
    edges: graph.edges.filter((e) => !dropped.has(e.source) && !dropped.has(e.target)),
  };

  const grown = addNewDescendants(pruned, template, newId);
  return {
    graph: { nodes: grown.nodes, edges: syncEdges(grown, template) },
    added: grown.nodes.length - pruned.nodes.length,
    updated,
    removed,
    keptDetached,
  };
}

/**
 * Neue Skills aus dem Template, die unter einem bereits uebernommenen Skill
 * haengen. Wurde nur ein Ast importiert, kommen auch nur dessen Zuwaechse an —
 * ein neuer Wurzel-Ast im Template bleibt aussen vor, den hat der Athlet nie
 * gewaehlt. Die Schleife laeuft mehrfach, damit auch ganze neue Unteraeste
 * ankommen und nicht nur deren erste Ebene.
 */
function addNewDescendants(
  graph: SkillGraph,
  template: SkillTemplate,
  newId: () => string,
): SkillGraph {
  const sourceById = new Map(template.graph.nodes.map((n) => [n.id, n]));
  const index = originIndex(graph);
  const nodes = [...graph.nodes];
  const taken = new Set(nodes.map((n) => n.id));

  let grew = true;
  while (grew) {
    grew = false;
    for (const source of template.graph.nodes) {
      const key = originKey({ templateId: template.id, nodeId: source.id });
      if (index.has(key)) continue;

      const parents = parentsOf(template.graph, source.id);
      if (!parents.length) continue;
      const anchorParent = parents.find((p) => {
        const local = index.get(originKey({ templateId: template.id, nodeId: p }));
        return local && !local.detached;
      });
      if (!anchorParent) continue;

      // Der neue Skill legt sich mit demselben Versatz an seinen Elternteil,
      // den er auch im Template hat — so bleibt der Baum lesbar, ohne die vom
      // Coach gesetzten Positionen anzufassen.
      const anchor = index.get(originKey({ templateId: template.id, nodeId: anchorParent }))!;
      const parentSource = sourceById.get(anchorParent)!;
      let id = newId();
      while (taken.has(id)) id = newId();
      taken.add(id);

      const node: SkillNode = {
        ...source,
        id,
        position: {
          x: anchor.position.x + (source.position.x - parentSource.position.x),
          y: anchor.position.y + (source.position.y - parentSource.position.y),
        },
        origin: { templateId: template.id, nodeId: source.id },
        detached: false,
      };
      nodes.push(node);
      index.set(key, node);
      grew = true;
    }
  }

  return { nodes, edges: graph.edges };
}

/**
 * Kanten zwischen zwei gekoppelten Skills gehoeren dem Template. Alles andere —
 * eigene Skills, geloeste Skills, quer gezogene Handarbeit — bleibt so, wie der
 * Coach es gebaut hat.
 */
function syncEdges(graph: SkillGraph, template: SkillTemplate) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const index = originIndex(graph);
  const coupledOrigin = (id: string) => {
    const node = byId.get(id);
    if (!node?.origin || node.origin.templateId !== template.id || node.detached) return null;
    return node.origin.nodeId;
  };

  const edges = graph.edges.filter((e) => {
    const source = coupledOrigin(e.source);
    const target = coupledOrigin(e.target);
    if (!source || !target) return true;
    return template.graph.edges.some((t) => t.source === source && t.target === target);
  });

  const seen = new Set(edges.map((e) => e.id));
  for (const edge of template.graph.edges) {
    const source = index.get(originKey({ templateId: template.id, nodeId: edge.source }));
    const target = index.get(originKey({ templateId: template.id, nodeId: edge.target }));
    if (!source || !target || source.detached || target.detached) continue;
    const id = edgeId(source.id, target.id);
    if (seen.has(id)) continue;
    seen.add(id);
    edges.push({ id, source: source.id, target: target.id });
  }

  return edges;
}

/**
 * Frischer Baum aus einem kompletten Template — fuer neu angelegte Athleten.
 * Geht bewusst ueber denselben Weg wie der Import-Dialog, damit auch diese
 * Baeume von Anfang an gekoppelt sind und Template-Aenderungen mitbekommen.
 */
export function adoptTemplate(template: SkillTemplate, newId: () => string): SkillGraph {
  return importFromTemplate(
    { nodes: [], edges: [] },
    template,
    template.graph.nodes.map((n) => n.id),
    { newId },
  ).graph;
}

/** Alle Skills, die einmal aus einem Template kamen und jetzt geloest sind. */
export function detachedNodes(graph: SkillGraph): SkillNode[] {
  return graph.nodes.filter((n) => n.origin && n.detached);
}

/**
 * Loest einen Skill vom Template, sobald sich sein Inhalt aendert. Reine
 * Positionsaenderungen laufen hier nicht durch — die kommen aus dem Canvas und
 * fassen `patch` nicht an.
 */
export function detachOnEdit(node: SkillNode, patch: Partial<SkillNode>): SkillNode {
  const touchesContent = OWNED_FIELDS.some(
    (field) => field in patch && patch[field] !== node[field],
  );
  if (!node.origin || node.detached || !touchesContent) return { ...node, ...patch };
  return { ...node, ...patch, detached: true };
}

/** Stellt die Template-Werte wieder her und koppelt den Skill zurueck. */
export function reattach(node: SkillNode, template: SkillTemplate): SkillNode {
  const source = template.graph.nodes.find((n) => n.id === node.origin?.nodeId);
  if (!source) return node;
  return { ...node, ...templateFieldsOf(source), detached: false };
}

/** Welche Templates in einem Baum stecken — fuer Abgleich und Hinweise. */
export function templateIdsIn(graph: SkillGraph): string[] {
  const ids = new Set<string>();
  for (const node of graph.nodes) {
    if (node.origin) ids.add(node.origin.templateId);
  }
  return [...ids];
}
