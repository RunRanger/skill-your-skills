import { useCallback, useMemo, useState } from 'react';
import {
  Box,
  Button,
  ButtonGroup,
  Chip,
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
import BoltIcon from '@mui/icons-material/Bolt';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import LinkIcon from '@mui/icons-material/Link';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import { SkillTreeCanvas } from '../../components/tree/SkillTreeCanvas';
import { autoLayout } from '../../domain/layout';
import { boundingBox, edgeId, levelForXp, totalXp } from '../../domain/graph';
import { detachOnEdit, detachedNodes, reattach } from '../../domain/templateSync';
import { newId } from '../../data/backend';
import { useQuery } from '../../data/hooks';
import type { SkillGraph, SkillNode, SkillState } from '../../domain/types';
import { ImportDialog } from './ImportDialog';

const QUICK_EMOJIS = ['💪', '🤸', '🧗', '🚀', '🔥', '🏆', '🎯', '⚡', '🧘', '🦵', '📐', '⭐'];

export interface TreeEditorProps {
  graph: SkillGraph;
  onChange: (graph: SkillGraph) => void;
  accentColor?: string;
  height?: number | string;
  /**
   * Nur beim Athleten gesetzt: Empfehlungen haengen an der Person, nicht am
   * Baum. Fehlt der Handler, blendet der Editor die Empfehlungsschaltflaeche
   * aus — im Template waere sie sinnlos.
   */
  recommended?: Record<string, string>;
  onToggleRecommended?: (nodeId: string) => void;
}

export function TreeEditor({
  graph,
  onChange,
  accentColor = '#7c4dff',
  height = '68vh',
  recommended,
  onToggleRecommended,
}: TreeEditorProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const templatesQuery = useQuery((b) => b.listTemplates(), []);
  const templates = useMemo(() => templatesQuery.data ?? [], [templatesQuery.data]);

  const selectedNode = useMemo(
    () => (selectedIds.length === 1 ? graph.nodes.find((n) => n.id === selectedIds[0]) ?? null : null),
    [graph.nodes, selectedIds],
  );

  const highlighted = useMemo(() => new Set(selectedIds), [selectedIds]);
  const recommendedIds = useMemo(
    () => new Set(Object.keys(recommended ?? {})),
    [recommended],
  );

  // Im Editor sind alle Skills gleich dargestellt — Fortschritt gibt es nur pro Athlet.
  const states = useMemo(() => {
    const map: Record<string, SkillState> = {};
    graph.nodes.forEach((n) => (map[n.id] = 'available'));
    return map;
  }, [graph.nodes]);

  const xpTotal = useMemo(() => totalXp(graph), [graph]);
  const loose = useMemo(() => detachedNodes(graph), [graph]);
  const sourceTemplate = selectedNode?.origin
    ? templates.find((t) => t.id === selectedNode.origin!.templateId) ?? null
    : null;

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

  /**
   * Inhaltliche Aenderungen loesen einen uebernommenen Skill vom Template —
   * sonst wuerde der naechste Abgleich die Handarbeit wieder ueberschreiben.
   */
  const updateSelected = (patch: Partial<SkillNode>) => {
    if (!selectedNode) return;
    onChange({
      nodes: graph.nodes.map((n) => (n.id === selectedNode.id ? detachOnEdit(n, patch) : n)),
      edges: graph.edges,
    });
  };

  const relink = () => {
    if (!selectedNode || !sourceTemplate) return;
    onChange({
      nodes: graph.nodes.map((n) =>
        n.id === selectedNode.id ? reattach(n, sourceTemplate) : n,
      ),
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

        <Tooltip title={`Alles zusammen ergibt Level ${levelForXp(xpTotal)}`}>
          <Chip
            size="small"
            color="primary"
            variant="outlined"
            icon={<BoltIcon />}
            label={`${xpTotal} XP gesamt`}
          />
        </Tooltip>

        <Tooltip title="Auswahl löschen (oder Entf-Taste)">
          <span>
            <IconButton color="error" disabled={!selectedIds.length} onClick={deleteSelected}>
              <DeleteIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ height }}>
        <Box sx={{ flex: 1, minHeight: 320 }}>
          <SkillTreeCanvas
            graph={graph}
            mode="edit"
            states={states}
            accentColor={accentColor}
            highlighted={highlighted}
            recommended={recommendedIds}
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
              <Typography variant="body2" color="text.secondary">
                {xpTotal} XP insgesamt — komplett durchgespielt Level {levelForXp(xpTotal)}
              </Typography>

              {loose.length > 0 && (
                <>
                  <Divider sx={{ my: 1 }} />
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                    <LinkOffIcon fontSize="small" color="warning" />
                    <Typography variant="body2" color="warning.main">
                      {loose.length} vom Template gelöst
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    Diese Skills wurden hier bearbeitet. Änderungen am Template kommen bei ihnen
                    nicht mehr an.
                  </Typography>
                  <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
                    {loose.map((node) => (
                      <Chip
                        key={node.id}
                        size="small"
                        variant="outlined"
                        color="warning"
                        label={`${node.emoji} ${node.title}`}
                        onClick={() => setSelectedIds([node.id])}
                      />
                    ))}
                  </Stack>
                </>
              )}
            </Stack>
          )}

          {selectedNode && (
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="subtitle1" sx={{ flex: 1 }}>
                  Skill bearbeiten
                </Typography>
                {selectedNode.origin && (
                  <Tooltip
                    title={
                      selectedNode.detached
                        ? 'Vom Template gelöst — Änderungen am Template kommen hier nicht mehr an'
                        : `Verknüpft mit „${sourceTemplate?.name ?? 'Template'}“`
                    }
                  >
                    <Chip
                      size="small"
                      variant="outlined"
                      color={selectedNode.detached ? 'warning' : 'default'}
                      icon={selectedNode.detached ? <LinkOffIcon /> : <LinkIcon />}
                      label={selectedNode.detached ? 'Gelöst' : 'Verknüpft'}
                    />
                  </Tooltip>
                )}
              </Stack>

              {selectedNode.detached && sourceTemplate && (
                <Button size="small" variant="outlined" startIcon={<LinkIcon />} onClick={relink}>
                  Wieder ans Template koppeln
                </Button>
              )}

              {onToggleRecommended && (
                <Button
                  size="small"
                  variant={recommendedIds.has(selectedNode.id) ? 'contained' : 'outlined'}
                  color="warning"
                  startIcon={recommendedIds.has(selectedNode.id) ? <StarIcon /> : <StarBorderIcon />}
                  onClick={() => onToggleRecommended(selectedNode.id)}
                >
                  {recommendedIds.has(selectedNode.id) ? 'Empfehlung aufheben' : 'Als Empfehlung markieren'}
                </Button>
              )}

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

      <Typography variant="caption" color="text.secondary">
        Verbinden: von der unteren Kante eines Skills auf die obere Kante eines anderen ziehen.
      </Typography>

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        graph={graph}
        onImport={(next) => onChange(next)}
      />
    </Stack>
  );
}
