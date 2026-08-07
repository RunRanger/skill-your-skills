import { useCallback, useMemo, useState } from 'react';
import {
  Box,
  Button,
  ButtonGroup,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import { SkillTreeCanvas } from '../../components/tree/SkillTreeCanvas';
import { autoLayout } from '../../domain/layout';
import { boundingBox, edgeId, mergeGraph } from '../../domain/graph';
import { newId } from '../../data/backend';
import type { SkillGraph, SkillNode, SkillState } from '../../domain/types';
import { ImportDialog } from './ImportDialog';

const QUICK_EMOJIS = ['💪', '🤸', '🧗', '🚀', '🔥', '🏆', '🎯', '⚡', '🧘', '🦵', '📐', '⭐'];

export interface TreeEditorProps {
  graph: SkillGraph;
  onChange: (graph: SkillGraph) => void;
  accentColor?: string;
  height?: number | string;
}

export function TreeEditor({ graph, onChange, accentColor = '#7c4dff', height = '68vh' }: TreeEditorProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importOpen, setImportOpen] = useState(false);

  const selectedNode = useMemo(
    () => (selectedIds.length === 1 ? graph.nodes.find((n) => n.id === selectedIds[0]) ?? null : null),
    [graph.nodes, selectedIds],
  );

  const highlighted = useMemo(() => new Set(selectedIds), [selectedIds]);

  // Im Editor sind alle Skills gleich dargestellt — Fortschritt gibt es nur pro Athlet.
  const states = useMemo(() => {
    const map: Record<string, SkillState> = {};
    graph.nodes.forEach((n) => (map[n.id] = 'available'));
    return map;
  }, [graph.nodes]);

  const handleSelectionChange = useCallback((ids: string[]) => setSelectedIds(ids), []);

  const addSkill = (parentId?: string) => {
    const parent = parentId ? graph.nodes.find((n) => n.id === parentId) : null;
    const box = boundingBox(graph);
    const position = parent
      ? { x: parent.position.x + 40, y: parent.position.y + 200 }
      : { x: box.maxX + 300, y: box.minY };

    const node: SkillNode = {
      id: newId(),
      title: 'Neuer Skill',
      description: '',
      criteria: '',
      emoji: '⭐',
      xp: 100,
      position,
    };
    onChange({
      nodes: [...graph.nodes, node],
      edges: parent ? [...graph.edges, { id: edgeId(parent.id, node.id), source: parent.id, target: node.id }] : graph.edges,
    });
    setSelectedIds([node.id]);
  };

  const updateSelected = (patch: Partial<SkillNode>) => {
    if (!selectedNode) return;
    onChange({
      nodes: graph.nodes.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n)),
      edges: graph.edges,
    });
  };

  const deleteSelected = () => {
    if (!selectedIds.length) return;
    onChange({
      nodes: graph.nodes.filter((n) => !selectedIds.includes(n.id)),
      edges: graph.edges.filter(
        (e) => !selectedIds.includes(e.source) && !selectedIds.includes(e.target),
      ),
    });
    setSelectedIds([]);
  };

  const handleImport = (incoming: SkillGraph) => {
    const box = boundingBox(graph);
    const incomingBox = boundingBox(incoming);
    const offset = graph.nodes.length
      ? { x: box.maxX + 340 - incomingBox.minX, y: box.minY - incomingBox.minY }
      : { x: 0, y: 0 };
    onChange(mergeGraph(graph, incoming, { offset, newId }));
  };

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <ButtonGroup variant="outlined" size="small">
          <Button startIcon={<AddIcon />} onClick={() => addSkill()}>
            Skill
          </Button>
          <Tooltip title="Skill als Nachfolger des ausgewählten anlegen">
            <span>
              <Button
                startIcon={<AccountTreeIcon />}
                disabled={!selectedNode}
                onClick={() => addSkill(selectedNode!.id)}
              >
                Unter-Skill
              </Button>
            </span>
          </Tooltip>
        </ButtonGroup>

        <Button
          size="small"
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={() => setImportOpen(true)}
        >
          Aus Template übernehmen
        </Button>

        <Button
          size="small"
          variant="outlined"
          startIcon={<AutoFixHighIcon />}
          onClick={() => onChange(autoLayout(graph))}
        >
          Auto-Layout
        </Button>

        <Box sx={{ flex: 1 }} />

        <Tooltip title="Auswahl löschen (oder Entf-Taste)">
          <span>
            <IconButton color="error" disabled={!selectedIds.length} onClick={deleteSelected}>
              <DeleteIcon />
            </IconButton>
          </span>
        </Tooltip>
        <Typography variant="caption" color="text.secondary">
          Verbinden: von der unteren Kante eines Skills auf die obere Kante eines anderen ziehen.
        </Typography>
      </Stack>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ height }}>
        <Box sx={{ flex: 1, minHeight: 320 }}>
          <SkillTreeCanvas
            graph={graph}
            mode="edit"
            states={states}
            accentColor={accentColor}
            highlighted={highlighted}
            onSelectionChange={handleSelectionChange}
            onGraphChange={onChange}
          />
        </Box>

        <Paper
          variant="outlined"
          sx={{
            width: { lg: 330 },
            p: 2,
            borderRadius: 3,
            overflow: 'auto',
            borderColor: alpha('#fff', 0.1),
          }}
        >
          {!selectedNode && (
            <Stack spacing={1}>
              <Typography variant="subtitle1">Kein Skill ausgewählt</Typography>
              <Typography variant="body2" color="text.secondary">
                Klick einen Skill an, um Titel, Kriterien und XP zu bearbeiten. Mehrfachauswahl mit
                Rahmen ziehen (Shift + Maus) funktioniert ebenfalls.
              </Typography>
              <Divider sx={{ my: 1 }} />
              <Typography variant="body2" color="text.secondary">
                {graph.nodes.length} Skills · {graph.edges.length} Verbindungen
              </Typography>
            </Stack>
          )}

          {selectedNode && (
            <Stack spacing={2}>
              <Typography variant="subtitle1">Skill bearbeiten</Typography>
              <TextField
                label="Titel"
                size="small"
                value={selectedNode.title}
                onChange={(e) => updateSelected({ title: e.target.value })}
                fullWidth
              />
              <Stack direction="row" spacing={1}>
                <TextField
                  label="Emoji"
                  size="small"
                  value={selectedNode.emoji}
                  onChange={(e) => updateSelected({ emoji: e.target.value })}
                  sx={{ width: 110 }}
                />
                <TextField
                  label="XP"
                  size="small"
                  type="number"
                  value={selectedNode.xp}
                  onChange={(e) => updateSelected({ xp: Number(e.target.value) || 0 })}
                  sx={{ flex: 1 }}
                />
              </Stack>
              <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {QUICK_EMOJIS.map((emoji) => (
                  <IconButton key={emoji} size="small" onClick={() => updateSelected({ emoji })}>
                    <Box sx={{ fontSize: 18 }}>{emoji}</Box>
                  </IconButton>
                ))}
              </Stack>
              <TextField
                label="Beschreibung"
                size="small"
                value={selectedNode.description}
                onChange={(e) => updateSelected({ description: e.target.value })}
                multiline
                minRows={2}
                fullWidth
              />
              <TextField
                label="Das muss sitzen (Kriterium)"
                size="small"
                value={selectedNode.criteria}
                onChange={(e) => updateSelected({ criteria: e.target.value })}
                multiline
                minRows={3}
                fullWidth
              />
            </Stack>
          )}
        </Paper>
      </Stack>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onImport={handleImport} />
    </Stack>
  );
}
