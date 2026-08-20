import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintIcon from '@mui/icons-material/Print';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SaveIcon from '@mui/icons-material/Save';
import UndoIcon from '@mui/icons-material/Undo';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import { computeProgress, levelForXp, totalXp } from '../../domain/graph';
import type { Athlete, SkillGraph } from '../../domain/types';
import { TreeEditor } from './TreeEditor';
import { ACCENT_COLORS, athleteLink } from './athleteMeta';
import { useAuth } from '../../auth/authContext';
import { useTeamContext } from './teamRouting';

interface Draft {
  name: string;
  teamId: string;
  emoji: string;
  accentColor: string;
  graph: SkillGraph;
  /** nodeId -> ISO-Zeitpunkt. Empfehlungen haengen an der Person, nicht am Baum. */
  recommended: Record<string, string>;
}

const toDraft = (athlete: Athlete): Draft => ({
  name: athlete.name,
  teamId: athlete.teamId ?? '',
  emoji: athlete.emoji,
  accentColor: athlete.accentColor,
  graph: athlete.graph,
  recommended: athlete.recommended ?? {},
});

export function AthleteEditorPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { backend, reload } = useBackend();

  const { base, team } = useTeamContext();
  const { status: authStatus } = useAuth();
  const athleteQuery = useQuery((b) => b.getAthlete(id), [id]);
  const athlete = athleteQuery.data;
  // Coaches duerfen die Team-Liste nicht lesen — sie sollen von den anderen
  // Teams gar nichts erfahren. Nur der angemeldete Admin kann umhaengen.
  const canListTeams = authStatus === 'signed-in';
  const teamsQuery = useQuery(
    (b) => (canListTeams ? b.listTeams() : Promise.resolve([])),
    [canListTeams],
  );
  const allTeams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);
  /** Ohne Admin-Rechte bleibt nur das eigene Team als Auswahl uebrig. */
  const teams = useMemo(
    () => (allTeams.length ? allTeams : team ? [team] : []),
    [allTeams, team],
  );
  const requestsQuery = useQuery(
    (b) => (athlete ? b.listRequests({ athleteId: athlete.id }) : Promise.resolve([])),
    [athlete?.id],
  );
  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!athlete || loadedFor.current === athlete.id) return;
    loadedFor.current = athlete.id;
    setDraft(toDraft(athlete));
  }, [athlete]);

  if (athleteQuery.loading && !athlete) return <CircularProgress />;
  if (!athlete || !draft) return <Alert severity="error">Athlet nicht gefunden.</Alert>;

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(athlete));
  const progress = computeProgress(athlete, requests);
  const doneSkills = athlete.graph.nodes.filter((n) => athlete.completed[n.id]);
  const possibleXp = totalXp(draft.graph);

  /**
   * Empfehlungen zu Skills, die es nicht mehr gibt, wuerden sonst ewig
   * mitgeschleppt — beim Speichern faellt der Rest weg.
   */
  const toggleRecommended = (nodeId: string) => {
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current.recommended };
      if (next[nodeId]) delete next[nodeId];
      else next[nodeId] = new Date().toISOString();
      return { ...current, recommended: next };
    });
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const alive = new Set(draft.graph.nodes.map((n) => n.id));
      const recommended = Object.fromEntries(
        Object.entries(draft.recommended).filter(([nodeId]) => alive.has(nodeId)),
      );
      await backend.updateAthlete(athlete.id, { ...draft, recommended });
      loadedFor.current = null;
      reload();
      // Nach einem Teamwechsel gehoert der Athlet in einen anderen Bereich.
      // Dessen Team-Link kennen wir hier nicht — also zurueck zur Liste, aus
      // der er jetzt verschwunden ist.
      if (draft.teamId !== (athlete.teamId ?? '')) {
        navigate(`${base}/athleten`, { replace: true });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const revoke = async (nodeId: string) => {
    const completed = { ...athlete.completed };
    delete completed[nodeId];
    await backend.updateAthlete(athlete.id, { completed });
    reload();
  };

  const link = athleteLink(athlete);

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`${base}/athleten`)}>
          Athleten
        </Button>
        <Box sx={{ flex: 1 }} />
        {dirty && <Chip size="small" color="warning" label="Ungespeicherte Änderungen" />}
        <Button
          startIcon={<PrintIcon />}
          component="a"
          href={`/druck/athlet/${athlete.id}`}
          target="_blank"
          rel="noreferrer"
        >
          Drucken
        </Button>
        <Button variant="contained" startIcon={<SaveIcon />} disabled={!dirty || saving} onClick={save}>
          Speichern
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, borderColor: alpha('#fff', 0.1) }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <TextField
              label="Name"
              size="small"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              sx={{ flex: 1 }}
            />
            <TextField
              label="Avatar"
              size="small"
              value={draft.emoji}
              onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}
              sx={{ width: 100 }}
            />
            <TextField
              select
              label="Team"
              size="small"
              value={draft.teamId}
              onChange={(e) => setDraft({ ...draft, teamId: e.target.value })}
              sx={{ minWidth: 190 }}
            >
              <MenuItem value="">Ohne Team</MenuItem>
              {teams.map((team) => (
                <MenuItem key={team.id} value={team.id}>
                  {team.emoji} {team.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Akzentfarbe"
              size="small"
              value={draft.accentColor}
              onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
              sx={{ width: 170 }}
            >
              {ACCENT_COLORS.map((color) => (
                <MenuItem key={color} value={color}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: color }} />
                    <span>{color}</span>
                  </Stack>
                </MenuItem>
              ))}
            </TextField>
            <Chip label={`Level ${progress.level}`} color="primary" />
            <Tooltip title={`Komplett durchgespielt wären das Level ${levelForXp(possibleXp)}`}>
              <Chip
                variant="outlined"
                label={`${progress.xp} / ${possibleXp} XP`}
              />
            </Tooltip>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <TextField
              label="Athleten-Link (kein Login nötig)"
              size="small"
              value={link}
              slotProps={{ input: { readOnly: true } }}
              fullWidth
            />
            <Tooltip title="Kopieren">
              <IconButton onClick={() => navigator.clipboard.writeText(link)}>
                <ContentCopyIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Öffnen">
              <IconButton onClick={() => window.open(`/a/${athlete.id}`, '_blank')}>
                <OpenInNewIcon />
              </IconButton>
            </Tooltip>
          </Stack>

          {doneSkills.length > 0 && (
            <Box>
              <Typography variant="caption" color="text.secondary">
                Bestätigte Skills — Klick auf das Symbol nimmt die Bestätigung zurück
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
                {doneSkills.map((skill) => (
                  <Chip
                    key={skill.id}
                    color="success"
                    variant="outlined"
                    label={`${skill.emoji} ${skill.title}`}
                    onDelete={() => revoke(skill.id)}
                    deleteIcon={<UndoIcon />}
                  />
                ))}
              </Stack>
            </Box>
          )}
        </Stack>
      </Paper>

      <Typography variant="h6">Skill-Tree von {athlete.name}</Typography>
      <TreeEditor
        graph={draft.graph}
        accentColor={draft.accentColor}
        onChange={(graph) => setDraft({ ...draft, graph })}
        recommended={draft.recommended}
        onToggleRecommended={toggleRecommended}
      />
    </Stack>
  );
}
