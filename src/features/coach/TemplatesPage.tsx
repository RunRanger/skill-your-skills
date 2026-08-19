import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import { emptyGraph } from '../../domain/graph';
import type { SkillTemplate } from '../../domain/types';
import { useTeamContext } from './teamRouting';

export function TemplatesPage() {
  const { backend, reload } = useBackend();
  const navigate = useNavigate();
  const { base } = useTeamContext();
  const templatesQuery = useQuery((b) => b.listTemplates(), []);
  const templates = templatesQuery.data ?? [];

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    try {
      const template = await backend.createTemplate({
        name: name.trim() || 'Neues Template',
        description: description.trim(),
        graph: emptyGraph(),
      });
      reload();
      setDialogOpen(false);
      setName('');
      setDescription('');
      navigate(`${base}/templates/${template.id}`);
    } finally {
      setBusy(false);
    }
  };

  const duplicate = async (template: SkillTemplate) => {
    await backend.createTemplate({
      name: `${template.name} (Kopie)`,
      description: template.description,
      graph: template.graph,
    });
    reload();
  };

  const remove = async (template: SkillTemplate) => {
    if (!window.confirm(`Template „${template.name}“ wirklich löschen?`)) return;
    await backend.deleteTemplate(template.id);
    reload();
  };

  if (templatesQuery.loading && !templatesQuery.data) return <CircularProgress />;

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="h5" sx={{ flex: 1 }}>
          Skill-Tree Templates
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
          Neues Template
        </Button>
      </Stack>

      <Stack
        direction="row"
       
        useFlexGap
        spacing={2}
        sx={{ flexWrap: 'wrap', '& > *': { width: { xs: '100%', sm: 'calc(50% - 8px)', lg: 'calc(33.333% - 11px)' } } }}
      >
        {templates.map((template) => (
          <Card key={template.id}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {template.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ minHeight: 40 }}>
                {template.description || 'Keine Beschreibung'}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <Chip size="small" label={`${template.graph.nodes.length} Skills`} />
                <Chip size="small" label={`${template.graph.edges.length} Verbindungen`} />
              </Stack>
            </CardContent>
            <CardActions>
              <Button
                size="small"
                startIcon={<EditIcon />}
                onClick={() => navigate(`${base}/templates/${template.id}`)}
              >
                Bearbeiten
              </Button>
              <Button size="small" startIcon={<ContentCopyIcon />} onClick={() => duplicate(template)}>
                Duplizieren
              </Button>
              <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => remove(template)}>
                Löschen
              </Button>
            </CardActions>
          </Card>
        ))}
      </Stack>

      {templates.length === 0 && (
        <Typography color="text.secondary">
          Noch keine Templates. Leg eins an — daraus bekommen neue Athleten ihren Erst-Entwurf.
        </Typography>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Neues Template</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} fullWidth autoFocus />
            <TextField
              label="Beschreibung"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              multiline
              minRows={2}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>Abbrechen</Button>
          <Button variant="contained" onClick={create} disabled={busy}>
            Anlegen & bearbeiten
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
