import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import GroupIcon from '@mui/icons-material/Group';
import LinkIcon from '@mui/icons-material/Link';
import LogoutIcon from '@mui/icons-material/Logout';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import SportsGymnasticsIcon from '@mui/icons-material/SportsGymnastics';
import { useAuth } from '../../auth/authContext';
import { newToken } from '../../data/backend';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import type { Team } from '../../domain/types';
import { NO_TEAM_SEGMENT, coachLink } from '../coach/teamRouting';
import { LoginCard } from './LoginCard';
import { TeamDialog } from './TeamDialog';

interface TeamRowProps {
  team: Team;
  athletes: number;
  onEdit: () => void;
  onDelete: () => void;
  onCopyLink: () => void;
  onCreateLink: () => void;
}

function TeamRow({ team, athletes, onEdit, onDelete, onCopyLink, onCreateLink }: TeamRowProps) {
  const link = team.token ? coachLink(team) : '';

  return (
    <Card>
      <CardContent>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Avatar
            sx={{
              width: 48,
              height: 48,
              fontSize: 24,
              bgcolor: alpha(team.accentColor, 0.28),
              border: `2px solid ${alpha(team.accentColor, 0.75)}`,
            }}
          >
            {team.emoji}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" noWrap>
              {team.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {team.description || 'Keine Beschreibung'}
            </Typography>
          </Box>
          <Chip
            size="small"
            icon={<GroupIcon />}
            label={`${athletes} Athlet${athletes === 1 ? '' : 'en'}`}
          />
          <Tooltip title="Bearbeiten">
            <IconButton onClick={onEdit}>
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Löschen">
            <IconButton onClick={onDelete} color="error">
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Stack>

        {link ? (
          <Stack direction="row" spacing={1} sx={{ mt: 2, alignItems: 'center' }}>
            <TextField
              label="Coach-Link (an den Coach dieses Teams schicken)"
              value={link}
              size="small"
              fullWidth
              slotProps={{ input: { readOnly: true } }}
              onFocus={(e) => e.target.select()}
            />
            <Tooltip title="Link kopieren">
              <IconButton onClick={onCopyLink}>
                <LinkIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Coach-Bereich öffnen">
              <IconButton component="a" href={link} target="_blank" rel="noreferrer">
                <OpenInNewIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        ) : (
          <Alert
            severity="warning"
            sx={{ mt: 2 }}
            action={
              <Button size="small" onClick={onCreateLink}>
                Link erzeugen
              </Button>
            }
          >
            Dieses Team hat noch keinen Coach-Link.
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Der einzige Bereich hinter einem echten Login. Ohne konfiguriertes Firebase
 * gibt es keine Anmeldung — dann laeuft die App ohnehin nur im localStorage
 * dieses Browsers und es gibt nichts zu schuetzen.
 */
export function AdminPage() {
  const { status: authStatus, email, signOut } = useAuth();
  const { backend, status: backendStatus, error: backendError, reload } = useBackend();

  const teamsQuery = useQuery((b) => b.listTeams(), []);
  const athletesQuery = useQuery((b) => b.listAthletes(), []);
  const teams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);
  const athletes = useMemo(() => athletesQuery.data ?? [], [athletesQuery.data]);

  const athleteCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const athlete of athletes) {
      const teamId = athlete.teamId ?? '';
      counts.set(teamId, (counts.get(teamId) ?? 0) + 1);
    }
    return counts;
  }, [athletes]);
  const orphans = athleteCount.get('') ?? 0;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (team: Team) => {
    setEditing(team);
    setDialogOpen(true);
  };

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setToast('Link kopiert');
    } catch {
      window.prompt('Link kopieren:', link);
    }
  };

  /** Teams aus der Zeit vor den Coach-Links haben noch keinen Token. */
  const createLink = async (team: Team) => {
    await backend.updateTeam(team.id, { token: newToken() });
    reload();
    setToast('Coach-Link erzeugt');
  };

  const remove = async (team: Team) => {
    const count = athleteCount.get(team.id) ?? 0;
    const hint =
      count === 0
        ? ''
        : count === 1
          ? '\n\nDer Athlet bleibt erhalten und landet unter „Ohne Team“.'
          : `\n\nDie ${count} Athleten bleiben erhalten und landen unter „Ohne Team“.`;
    if (!window.confirm(`Team „${team.name}“ löschen?${hint}\n\nDer Coach-Link wird ungültig.`)) {
      return;
    }
    await backend.deleteTeam(team.id);
    reload();
  };

  const header = (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: alpha('#0b0f1a', 0.85),
        backdropFilter: 'blur(10px)',
        borderBottom: `1px solid ${alpha('#fff', 0.08)}`,
      }}
    >
      <Toolbar sx={{ gap: 2 }}>
        <SportsGymnasticsIcon color="primary" />
        <Typography variant="h6" sx={{ fontWeight: 800 }} noWrap>
          Admin
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Chip
          size="small"
          variant="outlined"
          color={backendStatus === 'ready' ? 'success' : 'warning'}
          icon={backendStatus === 'ready' ? <CloudDoneIcon /> : <CloudOffIcon />}
          label={backendStatus === 'ready' ? 'Firebase' : 'Lokal (Fallback)'}
        />
        {authStatus === 'signed-in' && (
          <>
            <Typography
              variant="body2"
              color="text.secondary"
              noWrap
              sx={{ display: { xs: 'none', sm: 'block' } }}
            >
              {email}
            </Typography>
            <Tooltip title="Abmelden">
              <IconButton onClick={() => void signOut()} color="inherit">
                <LogoutIcon />
              </IconButton>
            </Tooltip>
          </>
        )}
      </Toolbar>
    </AppBar>
  );

  if (authStatus === 'loading') {
    return (
      <Box sx={{ minHeight: '100vh' }}>
        {header}
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </Box>
    );
  }

  if (authStatus === 'signed-out') {
    return (
      <Box sx={{ minHeight: '100vh' }}>
        {header}
        <LoginCard />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh' }}>
      {header}
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          {authStatus === 'unavailable' && (
            <Alert severity="info">
              Ohne Firebase-Konfiguration gibt es keine Anmeldung. Die App arbeitet nur im
              localStorage dieses Browsers — was du hier anlegst, sieht sonst niemand.
            </Alert>
          )}
          {backendStatus === 'fallback' && authStatus !== 'unavailable' && (
            <Alert severity="warning">
              Firebase ist nicht erreichbar — Änderungen landen nur im lokalen Fallback (nur dieser
              Browser).{backendError ? ` Grund: ${backendError}` : ''}
            </Alert>
          )}

          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4">Teams</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Jedes Team hat seinen eigenen Coach-Link. Schick ihn dem zuständigen Coach — er
                sieht damit nur dieses eine Team.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              Neues Team
            </Button>
          </Stack>

          {teamsQuery.loading && !teamsQuery.data && <CircularProgress />}

          {!teamsQuery.loading && teams.length === 0 && (
            <Alert severity="info">Noch keine Teams. Leg das erste über „Neues Team“ an.</Alert>
          )}

          <Stack spacing={2}>
            {teams.map((team) => (
              <TeamRow
                key={team.id}
                team={team}
                athletes={athleteCount.get(team.id) ?? 0}
                onEdit={() => openEdit(team)}
                onDelete={() => void remove(team)}
                onCopyLink={() => void copyLink(coachLink(team))}
                onCreateLink={() => void createLink(team)}
              />
            ))}
          </Stack>

          {orphans > 0 && (
            <Card>
              <CardContent>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar sx={{ width: 48, height: 48, fontSize: 24, bgcolor: alpha('#fff', 0.08) }}>
                    <PersonOffIcon />
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="h6">Ohne Team</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {orphans} Athlet{orphans === 1 ? '' : 'en'} ohne Zuordnung — hier kannst du
                      sie einem Team zuweisen.
                    </Typography>
                  </Box>
                  <Button
                    component={Link}
                    to={`/coach/${NO_TEAM_SEGMENT}/athleten`}
                    variant="outlined"
                  >
                    Öffnen
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}
        </Stack>
      </Container>

      <TeamDialog open={dialogOpen} team={editing} onClose={() => setDialogOpen(false)} />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={2000}
        onClose={() => setToast(null)}
        message={toast ?? ''}
      />
    </Box>
  );
}
