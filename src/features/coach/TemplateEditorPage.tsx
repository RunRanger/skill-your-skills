import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
  alpha,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import type { SkillGraph, SkillTemplate } from '../../domain/types';
import { TreeEditor } from './TreeEditor';
import { useTeamContext } from './teamRouting';

interface Draft {
  name: string;
  description: string;
  graph: SkillGraph;
}

const toDraft = (template: SkillTemplate): Draft => ({
  name: template.name,
  description: template.description,
  graph: template.graph,
});

export function TemplateEditorPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { backend, reload } = useBackend();
  const { base } = useTeamContext();

  const templateQuery = useQuery((b) => b.getTemplate(id), [id]);
  const template = templateQuery.data;

  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);

  // Nur beim ersten Laden uebernehmen — spaetere Realtime-Updates duerfen
  // laufende Bearbeitungen nicht ueberschreiben.
  useEffect(() => {
    if (!template || loadedFor.current === template.id) return;
    loadedFor.current = template.id;
    setDraft(toDraft(template));
  }, [template]);

  if (templateQuery.loading && !template) return <CircularProgress />;
  if (!template || !draft) return <Alert severity="error">Template nicht gefunden.</Alert>;

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(template));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await backend.updateTemplate(template.id, draft);
      loadedFor.current = null;
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`${base}/templates`)}>
          Templates
        </Button>
        <Box sx={{ flex: 1 }} />
        {dirty && <Chip size="small" color="warning" label="Ungespeicherte Änderungen" />}
        <Button variant="contained" startIcon={<SaveIcon />} disabled={!dirty || saving} onClick={save}>
          Speichern
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, borderColor: alpha('#fff', 0.1) }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            label="Name"
            size="small"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            sx={{ flex: 1 }}
          />
          <TextField
            label="Beschreibung"
            size="small"
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            sx={{ flex: 2 }}
          />
        </Stack>
      </Paper>

      <Typography variant="h6">Skill-Tree</Typography>
      <TreeEditor graph={draft.graph} onChange={(graph) => setDraft({ ...draft, graph })} />
    </Stack>
  );
}
