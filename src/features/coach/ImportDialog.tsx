import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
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
import { useQuery } from '../../data/hooks';
import { collectBranch, rootsOf, subgraph } from '../../domain/graph';
import type { SkillGraph, SkillState } from '../../domain/types';
import { SkillTreeCanvas } from '../../components/tree/SkillTreeCanvas';

export interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImport: (graph: SkillGraph) => void;
}

/**
 * Uebernimmt einen ganzen Template-Baum, einzelne Aeste oder frei gewaehlte
 * Skills. Kanten zwischen ausgewaehlten Skills bleiben erhalten, alles andere
 * faellt weg — so lassen sich Aeste aus mehreren Templates neu kombinieren.
 */
export function ImportDialog({ open, onClose, onImport }: ImportDialogProps) {
  const templatesQuery = useQuery((b) => b.listTemplates(), []);
  const templates = useMemo(() => templatesQuery.data ?? [], [templatesQuery.data]);

  const [templateId, setTemplateId] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const template = templates.find((t) => t.id === templateId) ?? null;

  useEffect(() => {
    if (open && !templateId && templates.length) setTemplateId(templates[0].id);
  }, [open, templateId, templates]);

  useEffect(() => {
    if (!template) return;
    setSelected(new Set(template.graph.nodes.map((n) => n.id)));
  }, [template]);

  const branches = useMemo(() => {
    if (!template) return [];
    const assigned = new Set<string>();
    return rootsOf(template.graph).map((root) => {
      const ids = [...collectBranch(template.graph, root.id)].filter((id) => !assigned.has(id));
      ids.forEach((id) => assigned.add(id));
      return { root, ids };
    });
  }, [template]);

  const previewStates = useMemo(() => {
    const states: Record<string, SkillState> = {};
    template?.graph.nodes.forEach((n) => {
      states[n.id] = selected.has(n.id) ? 'available' : 'locked';
    });
    return states;
  }, [template, selected]);

  const toggle = (ids: string[], checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  const handleImport = () => {
    if (!template) return;
    onImport(subgraph(template.graph, selected));
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Aus Template übernehmen</DialogTitle>
      <DialogContent dividers>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ height: { md: 520 } }}>
          <Stack spacing={1.5} sx={{ width: { md: 380 }, overflow: 'auto', pr: 1 }}>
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
                  {t.name}
                </MenuItem>
              ))}
            </TextField>

            {template && (
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  onClick={() => setSelected(new Set(template.graph.nodes.map((n) => n.id)))}
                >
                  Alles
                </Button>
                <Button size="small" onClick={() => setSelected(new Set())}>
                  Nichts
                </Button>
                <Box sx={{ flex: 1 }} />
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                  {selected.size} ausgewählt
                </Typography>
              </Stack>
            )}

            <Divider />

            {branches.map(({ root, ids }) => {
              const checkedCount = ids.filter((id) => selected.has(id)).length;
              return (
                <Box key={root.id}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={checkedCount === ids.length && ids.length > 0}
                        indeterminate={checkedCount > 0 && checkedCount < ids.length}
                        onChange={(e) => toggle(ids, e.target.checked)}
                      />
                    }
                    label={
                      <Typography sx={{ fontWeight: 700 }}>
                        {root.emoji} Ast „{root.title}“ ({ids.length})
                      </Typography>
                    }
                  />
                  <Stack sx={{ pl: 3.5 }}>
                    {ids
                      .filter((id) => id !== root.id)
                      .map((id) => {
                        const node = template!.graph.nodes.find((n) => n.id === id)!;
                        return (
                          <FormControlLabel
                            key={id}
                            control={
                              <Checkbox
                                size="small"
                                checked={selected.has(id)}
                                onChange={(e) => toggle([id], e.target.checked)}
                              />
                            }
                            label={
                              <Typography variant="body2">
                                {node.emoji} {node.title}
                              </Typography>
                            }
                          />
                        );
                      })}
                  </Stack>
                </Box>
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
                highlighted={selected}
                fitViewKey={template.id}
                minimap={false}
              />
            )}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Abbrechen</Button>
        <Button variant="contained" disabled={!selected.size} onClick={handleImport}>
          {selected.size} Skills übernehmen
        </Button>
      </DialogActions>
    </Dialog>
  );
}
