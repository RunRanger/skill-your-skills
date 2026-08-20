import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Box, alpha, useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import { SkillNodeCard, type SkillFlowNode } from './SkillNodeCard';
import { canConnect, edgeId } from '../../domain/graph';
import { skillColors } from '../../theme';
import type { SkillGraph, SkillNode, SkillState } from '../../domain/types';

const nodeTypes = { skill: SkillNodeCard };

export interface SkillTreeCanvasProps {
  graph: SkillGraph;
  mode: 'view' | 'edit';
  states?: Record<string, SkillState>;
  accentColor?: string;
  /** Hervorgehobene Knoten, z. B. der gerade ausgewaehlte Ast im Import-Dialog. */
  highlighted?: Set<string>;
  /** Vom Coach empfohlene Skills — bekommen einen Stern. */
  recommended?: Set<string>;
  onSkillClick?: (skill: SkillNode) => void;
  onGraphChange?: (graph: SkillGraph) => void;
  onSelectionChange?: (nodeIds: string[]) => void;
  fitViewKey?: string;
  minimap?: boolean;
}

function toFlowNodes(
  graph: SkillGraph,
  states: Record<string, SkillState> | undefined,
  mode: 'view' | 'edit',
  accentColor: string,
  highlighted: Set<string> | undefined,
  recommended: Set<string> | undefined,
): SkillFlowNode[] {
  return graph.nodes.map((skill) => ({
    id: skill.id,
    type: 'skill' as const,
    position: skill.position,
    data: {
      skill,
      state: states?.[skill.id] ?? 'available',
      mode,
      accentColor,
      branchSelected: highlighted?.has(skill.id) ?? false,
      recommended: recommended?.has(skill.id) ?? false,
      detached: Boolean(skill.detached),
    },
    draggable: mode === 'edit',
  }));
}

function toFlowEdges(graph: SkillGraph, states?: Record<string, SkillState>): Edge[] {
  return graph.edges.map((edge) => {
    const done = states?.[edge.target] === 'done';
    const unlockable = states ? states[edge.source] === 'done' : false;
    const color = done ? skillColors.done : unlockable ? skillColors.available : '#4b5563';
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      animated: unlockable && !done,
      style: { stroke: color, strokeWidth: done || unlockable ? 2.5 : 1.6 },
    };
  });
}

function CanvasInner({
  graph,
  mode,
  states,
  accentColor = '#7c4dff',
  highlighted,
  recommended,
  onSkillClick,
  onGraphChange,
  onSelectionChange,
  minimap = true,
}: SkillTreeCanvasProps) {
  const flowNodes = useMemo(
    () => toFlowNodes(graph, states, mode, accentColor, highlighted, recommended),
    [graph, states, mode, accentColor, highlighted, recommended],
  );
  const flowEdges = useMemo(() => toFlowEdges(graph, states), [graph, states]);

  // Auf kleinen Displays frisst die Minimap zu viel von der ohnehin knappen
  // Flaeche und liegt beim Wischen im Weg.
  const compact = useMediaQuery((t: Theme) => t.breakpoints.down('md'));

  const [nodes, setNodes, onNodesChangeBase] = useNodesState<SkillFlowNode>(flowNodes);
  const [edges, setEdges, onEdgesChangeBase] = useEdgesState<Edge>(flowEdges);

  useEffect(() => {
    setNodes((current) => {
      const selection = new Map(current.map((n) => [n.id, n.selected]));
      return flowNodes.map((n) => ({ ...n, selected: selection.get(n.id) ?? false }));
    });
  }, [flowNodes, setNodes]);

  useEffect(() => {
    setEdges(flowEdges);
  }, [flowEdges, setEdges]);

  // Auswahl nach aussen melden — nur wenn sie sich wirklich geaendert hat,
  // sonst schaukeln sich Parent-Render und Node-Rebuild gegenseitig hoch.
  const lastSelectionRef = useRef('');
  useEffect(() => {
    if (!onSelectionChange) return;
    const selectedIds = nodes.filter((n) => n.selected).map((n) => n.id);
    const key = selectedIds.join('|');
    if (key === lastSelectionRef.current) return;
    lastSelectionRef.current = key;
    onSelectionChange(selectedIds);
  }, [nodes, onSelectionChange]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<SkillFlowNode>[]) => {
      onNodesChangeBase(changes);
      if (mode !== 'edit' || !onGraphChange) return;

      const removed = changes.filter((c) => c.type === 'remove').map((c) => c.id);
      if (removed.length) {
        onGraphChange({
          nodes: graph.nodes.filter((n) => !removed.includes(n.id)),
          edges: graph.edges.filter(
            (e) => !removed.includes(e.source) && !removed.includes(e.target),
          ),
        });
      }
    },
    [graph, mode, onGraphChange, onNodesChangeBase],
  );

  const handleNodeDragStop = useCallback(
    (_event: unknown, _node: SkillFlowNode, dragged: SkillFlowNode[]) => {
      if (mode !== 'edit' || !onGraphChange) return;
      const moved = new Map(dragged.map((n) => [n.id, n.position]));
      onGraphChange({
        nodes: graph.nodes.map((n) => ({ ...n, position: moved.get(n.id) ?? n.position })),
        edges: graph.edges,
      });
    },
    [graph, mode, onGraphChange],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange<Edge>[]) => {
      onEdgesChangeBase(changes);
      if (mode !== 'edit' || !onGraphChange) return;
      const removed = changes.filter((c) => c.type === 'remove').map((c) => c.id);
      if (removed.length) {
        onGraphChange({ nodes: graph.nodes, edges: graph.edges.filter((e) => !removed.includes(e.id)) });
      }
    },
    [graph, mode, onEdgesChangeBase, onGraphChange],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (mode !== 'edit' || !onGraphChange) return;
      const { source, target } = connection;
      if (!source || !target || !canConnect(graph, source, target)) return;
      onGraphChange({
        nodes: graph.nodes,
        edges: [...graph.edges, { id: edgeId(source, target), source, target }],
      });
    },
    [graph, mode, onGraphChange],
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={handleNodesChange}
      onEdgesChange={handleEdgesChange}
      onConnect={handleConnect}
      onNodeDragStop={handleNodeDragStop}
      onNodeClick={(_, node) => onSkillClick?.((node as SkillFlowNode).data.skill)}
      nodesDraggable={mode === 'edit'}
      nodesConnectable={mode === 'edit'}
      elementsSelectable
      deleteKeyCode={mode === 'edit' ? ['Delete', 'Backspace'] : null}
      fitView
      fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
      minZoom={0.15}
      proOptions={{ hideAttribution: true }}
    >
      <Background variant={BackgroundVariant.Dots} gap={26} size={1.4} color="rgba(255,255,255,0.12)" />
      <Controls showInteractive={false} />
      {minimap && !compact && (
        <MiniMap
          pannable
          zoomable
          maskColor="rgba(11,15,26,0.75)"
          style={{ background: '#0b0f1a', border: '1px solid rgba(255,255,255,0.1)' }}
          nodeColor={(n) => {
            const data = (n as SkillFlowNode).data;
            return data.state === 'available' ? accentColor : skillColors[data.state];
          }}
        />
      )}
    </ReactFlow>
  );
}

export function SkillTreeCanvas(props: SkillTreeCanvasProps) {
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        borderRadius: 3,
        overflow: 'hidden',
        border: `1px solid ${alpha('#fff', 0.08)}`,
        '& .react-flow__attribution': { display: 'none' },
      }}
    >
      <ReactFlowProvider>
        <CanvasInner key={props.fitViewKey} {...props} />
      </ReactFlowProvider>
    </Box>
  );
}
