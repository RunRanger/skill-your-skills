import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
  alpha,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useQuery } from '../../data/hooks';
import { newId } from '../../data/backend';
import { boundingBox, childrenOf, collectBranch, rootsOf, totalXp } from '../../domain/graph';
import { expandToBranches, importFromTemplate, originIndex, originKey } from '../../domain/templateSync';
import type { SkillGraph, SkillNode, SkillState } from '../../domain/types';
import { SkillTreeCanvas } from '../../components/tree/SkillTreeCanvas';

export interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
  /** Der Baum, in den uebernommen wird — liefert den Doppel-Import-Abgleich. */
  graph: SkillGraph;
  onImport: (graph: SkillGraph) => void;
}

/** Ein waehlbarer Ast: Wurzel plus alles, was darunter haengt. */
interface BranchOption {
  node: SkillNode;
  depth: number;
  ids: string[];
  xp: number;
  /** Schon vollstaendig im Zielbaum — nichts mehr zu holen. */
  present: boolean;
}

/**
 * Uebernimmt Aeste eines Templates. Bewusst keine Einzelauswahl mehr: wer einen
 * Skill waehlt, bekommt alle Unterskills mit. Nur so bleibt der Baum beim
 * Athleten zusammenhaengend, und nur so weiss ein spaeterer Abgleich, wohin ein
 * neu angelegter Unterskill gehoert.
 */
export function ImportDialog({ open, onClose, graph, onImport }: ImportDialogProps) {
  const templatesQuery = useQuery((b) => b.listTemplates(), []);
  const templates = useMemo(() => templatesQuery.data ?? [], [templatesQuery.data]);

  const [templateId, setTemplateId] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const template = templates.find((t) => t.id === templateId) ?? null;

  useEffect(() => {
    if (open && !templateId && templates.length) setTemplateId(templates[0].id);
  }, [open, templateId, templates]);

  /** Was aus diesem Template schon im Zielbaum steckt. */
  const alreadyThere = useMemo(() => {
    if (!template) return new Set<string>();
    const index = originIndex(graph);
    const ids = new Set<string>();
    for (const node of template.graph.nodes) {
      if (index.has(originKey({ templateId: template.id, nodeId: node.id }))) ids.add(node.id);
    }
    return ids;
  }, [graph, template]);

  /**
   * Jeder Skill ist ein moeglicher Ansatzpunkt — auch mitten im Baum, damit
   * sich ein Teilast einzeln holen laesst. Eingerueckt nach Tiefe.
   */
  const options = useMemo<BranchOption[]>(() => {
    if (!template) return [];
    const result: BranchOption[] = [];
    const seen = new Set<string>();
    const walk = (nodeId: string, depth: number) => {
      if (seen.has(nodeId)) return;
      seen.add(nodeId);
      const node = template.graph.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const ids = [...collectBranch(template.graph, nodeId)];
      result.push({
        node,
        depth,
        ids,
        xp: ids.reduce(
          (sum, id) => sum + (template.graph.nodes.find((n) => n.id === id)?.xp ?? 0),
          0,
        ),
        present: ids.every((id) => alreadyThere.has(id)),
      });
      childrenOf(template.graph, nodeId).forEach((child) => walk(child, depth + 1));
    };
    rootsOf(template.graph).forEach((root) => walk(root.id, 0));
    return result;
  }, [template, alreadyThere]);

  useEffect(() => {
    // Standard: alles, was noch fehlt. Der haeufigste Fall ist "nimm den Rest".
    if (!template) return;
    setPicked(new Set(rootsOf(template.graph).map((r) => r.id)));
  }, [template]);

  /** Auswahl inklusive aller Unteraeste — genau das wird uebernommen. */
  const effective = useMemo(
    () => (template ? expandToBranches(template.graph, picked) : new Set<string>()),
    [template, picked],
  );
  const fresh = useMemo(
    () => [...effective].filter((id) => !alreadyThere.has(id)),
    [effective, alreadyThere],
  );

  const previewStates = useMemo(() => {
    const states: Record<string, SkillState> = {};
    template?.graph.nodes.forEach((n) => {
      states[n.id] = alreadyThere.has(n.id)
        ? 'done'
        : effective.has(n.id)
          ? 'available'
          : 'locked';
    });
    return states;
  }, [template, effective, alreadyThere]);

  const toggle = (rootId: string, checked: boolean) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(rootId);
      } else {
        // Auch die Eltern loesen: sonst zieht deren Ast den Skill sofort wieder
        // herein und das Haekchen liesse sich gar nicht entfernen.
        next.delete(rootId);
        if (template) {
          for (const id of [...next]) {
            if (collectBranch(template.graph, id).has(rootId)) next.delete(id);
          }
        }
      }
      return next;
    });
  };

  const handleImport = () => {
    if (!template) return;
    const box = boundingBox(graph);
    const incomingBox = boundingBox(template.graph);
    const offset = graph.nodes.length
      ? { x: box.maxX + 340 - incomingBox.minX, y: box.minY - incomingBox.minY }
      : { x: 0, y: 0 };
    onImport(importFromTemplate(graph, template, picked, { offset, newId }).graph);
    onClose();
  };

  const freshXp = useMemo(
    () =>
      template
        ? fresh.reduce((sum, id) => sum + (template.graph.nodes.find((n) => n.id === id)?.xp ?? 0), 0)
        : 0,
    [template, fresh],
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Aus Template übernehmen</DialogTitle>
      <DialogContent dividers>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ height: { md: 520 } }}>
          <Stack spacing={1.5} sx={{ width: { md: 400 }, overflow: 'auto', pr: 1 }}>
            <TextField
              select
              size="small"
              label="Template"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              fullWidth
            >
              {templates.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.name} ({t.graph.nodes.length} Skills · {totalXp(t.graph)} XP)
                </MenuItem>
              ))}
            </TextField>

            <Typography variant="caption" color="text.secondary">
              Ausgewählt wird immer ein ganzer Ast: Unterskills kommen automatisch mit.
            </Typography>

            {template && (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Button
                  size="small"
                  onClick={() => setPicked(new Set(rootsOf(template.graph).map((r) => r.id)))}
                >
                  Alles
                </Button>
                <Button size="small" onClick={() => setPicked(new Set())}>
                  Nichts
                </Button>
                <Box sx={{ flex: 1 }} />
                <Chip size="small" label={`${fresh.length} neu · ${freshXp} XP`} />
              </Stack>
            )}

            <Divider />

            {options.map(({ node, depth, ids, xp, present }) => {
              const checked = effective.has(node.id);
              return (
                <Stack
                  key={node.id}
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: 'center', pl: depth * 2.5 }}
                >
                  <FormControlLabel
                    sx={{ flex: 1, mr: 0 }}
                    control={
                      <Checkbox
                        size={depth ? 'small' : 'medium'}
                        checked={checked}
                        disabled={present}
                        onChange={(e) => toggle(node.id, e.target.checked)}
                      />
                    }
                    label={
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Typography
                          variant={depth ? 'body2' : 'body1'}
                          sx={{ fontWeight: depth ? 500 : 700 }}
                        >
                          {node.emoji} {node.title}
                        </Typography>
                        {ids.length > 1 && (
                          <Typography variant="caption" color="text.secondary">
                            +{ids.length - 1} · {xp} XP
                          </Typography>
                        )}
                        {present && (
                          <Chip
                            size="small"
                            variant="outlined"
                            color="success"
                            icon={<CheckCircleIcon />}
                            label="schon da"
                          />
                        )}
                      </Stack>
                    }
                  />
                </Stack>
              );
            })}
          </Stack>

          <Box
            sx={{
              flex: 1,
              minHeight: 320,
              borderRadius: 3,
              border: `1px solid ${alpha('#fff', 0.08)}`,
              overflow: 'hidden',
            }}
          >
            {template && (
              <SkillTreeCanvas
                graph={template.graph}
                mode="view"
                states={previewStates}
                highlighted={effective}
                fitViewKey={template.id}
                minimap={false}
              />
            )}
          </Box>
        </Stack>

        {template && fresh.length === 0 && effective.size > 0 && (
          <Alert severity="info" sx={{ mt: 2 }}>
            Alles Ausgewählte steckt schon in diesem Baum — es käme nichts dazu.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Abbrechen</Button>
        <Button variant="contained" disabled={!fresh.length} onClick={handleImport}>
          {fresh.length} Skills übernehmen
        </Button>
      </DialogActions>
    </Dialog>
  );
}
