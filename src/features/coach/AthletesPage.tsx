import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Box,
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
  IconButton,
  LinearProgress,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import LinkIcon from '@mui/icons-material/Link';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import { computeProgress, emptyGraph } from '../../domain/graph';
import type { Athlete } from '../../domain/types';
import { ACCENT_COLORS, ATHLETE_EMOJIS, athleteLink } from './athleteMeta';
import { useTeamContext } from './teamRouting';

export function AthletesPage() {
  const { backend, reload } = useBackend();
  const navigate = useNavigate();

  const { teamId, base } = useTeamContext();
  const athletesQuery = useQuery((b) => b.listAthletes({ teamId }), [teamId]);
  const templatesQuery = useQuery((b) => b.listTemplates(), []);
  const athletes = useMemo(() => athletesQuery.data ?? [], [athletesQuery.data]);
  const templates = templatesQuery.data ?? [];
  const athleteIds = useMemo(() => athletes.map((a) => a.id), [athletes]);
  const requestsQuery = useQuery((b) => b.listRequests({ athleteIds }), [athleteIds.join('|')]);
  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏅');
  const [accentColor, setAccentColor] = useState(ACCENT_COLORS[0]);
  const [templateId, setTemplateId] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    try {
      const template = templates.find((t) => t.id === templateId);
      const athlete = await backend.createAthlete({
        name: name.trim() || 'Namenlos',
        teamId,
        emoji,
        accentColor,
        graph: template ? template.graph : emptyGraph(),
        completed: {},
      });
      reload();
      setOpen(false);
      setName('');
      navigate(`${base}/athleten/${athlete.id}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (athlete: Athlete) => {
    if (!window.confirm(`Athlet „${athlete.name}“ und alle Anfragen löschen?`)) return;
    await backend.deleteAthlete(athlete.id);
    reload();
  };

  const copyLink = async (athlete: Athlete) => {
    const link = athleteLink(athlete);
    try {
      await navigator.clipboard.writeText(link);
      setToast('Link kopiert');
    } catch {
      window.prompt('Link kopieren:', link);
    }
  };

  if (athletesQuery.loading && !athletesQuery.data) return <CircularProgress />;

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="h5" sx={{ flex: 1 }}>
          Athleten
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
          Neuer Athlet
        </Button>
      </Stack>

      <Stack
        direction="row"
       
        useFlexGap
        spacing={2}
        sx={{ flexWrap: 'wrap', '& > *': { width: { xs: '100%', sm: 'calc(50% - 8px)', lg: 'calc(33.333% - 11px)' } } }}
      >
        {athletes.map((athlete) => {
          const progress = computeProgress(athlete, requests);
          const pending = requests.filter((r) => r.athleteId === athlete.id && r.status === 'pending').length;
          const percent = progress.totalCount ? (progress.doneCount / progress.totalCount) * 100 : 0;
          return (
            <Card key={athlete.id}>
              <CardContent>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar
                    sx={{
                      bgcolor: alpha(athlete.accentColor, 0.3),
                      border: `2px solid ${alpha(athlete.accentColor, 0.8)}`,
                      fontSize: 22,
                    }}
                  >
                    {athlete.emoji}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="h6" noWrap>
                      {athlete.name}
                    </Typography>
                    <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', mt: 0.5 }} useFlexGap>
                      <Chip size="small" label={`Level ${progress.level}`} />
                      <Chip size="small" label={`${progress.doneCount}/${progress.totalCount} Skills`} />
                      {pending > 0 && <Chip size="small" color="warning" label={`${pending} offen`} />}
                    </Stack>
                  </Box>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={percent}
                  sx={{
                    mt: 2,
                    height: 8,
                    borderRadius: 4,
                    bgcolor: alpha('#fff', 0.1),
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 4,
                      backgroundImage: `linear-gradient(90deg, ${athlete.accentColor}, #fbbf24)`,
                    },
                  }}
                />
              </CardContent>
              <CardActions>
                <Button size="small" startIcon={<EditIcon />} onClick={() => navigate(`${base}/athleten/${athlete.id}`)}>
                  Baum
                </Button>
                <Tooltip title="Athleten-Link kopieren">
                  <IconButton size="small" onClick={() => copyLink(athlete)}>
                    <LinkIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Athletenansicht öffnen">
                  <IconButton size="small" onClick={() => window.open(`/a/${athlete.token}`, '_blank')}>
                    <OpenInNewIcon />
                  </IconButton>
                </Tooltip>
                <Box sx={{ flex: 1 }} />
                <IconButton size="small" color="error" onClick={() => remove(athlete)}>
                  <DeleteIcon />
                </IconButton>
              </CardActions>
            </Card>
          );
        })}
      </Stack>

      {athletes.length === 0 && (
        <Typography color="text.secondary">
          Noch keine Athleten. Leg einen an und schick ihm den Link — mehr braucht er nicht.
        </Typography>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Neuer Athlet</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} fullWidth autoFocus />
            <TextField
              select
              label="Skill-Tree Entwurf"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              helperText="Der Baum lässt sich danach frei anpassen und um Äste aus anderen Templates ergänzen."
              fullWidth
            >
              <MenuItem value="">Leerer Baum</MenuItem>
              {templates.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.name} ({t.graph.nodes.length} Skills)
                </MenuItem>
              ))}
            </TextField>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Avatar
              </Typography>
              <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {ATHLETE_EMOJIS.map((item) => (
                  <IconButton
                    key={item}
                    onClick={() => setEmoji(item)}
                    sx={{ border: emoji === item ? '2px solid' : '2px solid transparent', borderColor: 'primary.main' }}
                  >
                    <Box sx={{ fontSize: 20 }}>{item}</Box>
                  </IconButton>
                ))}
              </Stack>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Akzentfarbe
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                {ACCENT_COLORS.map((color) => (
                  <Box
                    key={color}
                    onClick={() => setAccentColor(color)}
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      bgcolor: color,
                      cursor: 'pointer',
                      border: accentColor === color ? '3px solid #fff' : '3px solid transparent',
                    }}
                  />
                ))}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpen(false)}>Abbrechen</Button>
          <Button variant="contained" onClick={create} disabled={busy}>
            Anlegen & Baum öffnen
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={2500}
        onClose={() => setToast(null)}
        message={toast}
      />
    </Stack>
  );
}
