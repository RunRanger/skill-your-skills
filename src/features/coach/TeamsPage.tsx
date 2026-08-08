import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  AppBar,
  Avatar,
  Badge,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Container,
  CircularProgress,
  Stack,
  Toolbar,
  Typography,
  alpha,
} from '@mui/material';
import SportsGymnasticsIcon from '@mui/icons-material/SportsGymnastics';
import GroupIcon from '@mui/icons-material/Group';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import { NO_TEAM_SEGMENT, coachPath } from './teamRouting';

interface TeamCardProps {
  emoji: string;
  name: string;
  description: string;
  accentColor: string;
  athletes: number;
  pending: number;
  onOpen: () => void;
}

function TeamCard({ emoji, name, description, accentColor, athletes, pending, onOpen }: TeamCardProps) {
  return (
    <Card>
      <CardActionArea onClick={onOpen} sx={{ height: '100%' }}>
        <CardContent>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Avatar
              sx={{
                width: 54,
                height: 54,
                fontSize: 26,
                bgcolor: alpha(accentColor, 0.28),
                border: `2px solid ${alpha(accentColor, 0.75)}`,
              }}
            >
              {emoji}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6" noWrap>
                {name}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {description || 'Keine Beschreibung'}
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap' }} useFlexGap>
            <Chip size="small" icon={<GroupIcon />} label={`${athletes} Athlet${athletes === 1 ? '' : 'en'}`} />
            {pending > 0 && (
              <Chip
                size="small"
                color="warning"
                icon={<HourglassTopIcon />}
                label={`${pending} offen`}
              />
            )}
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

/**
 * Einstieg in den Coach-Bereich: erst Team wählen, dann arbeiten.
 * Teams selbst werden manuell in Appwrite gepflegt.
 */
export function TeamsPage() {
  const navigate = useNavigate();
  const { status, error } = useBackend();

  const teamsQuery = useQuery((b) => b.listTeams(), []);
  const athletesQuery = useQuery((b) => b.listAthletes(), []);
  const requestsQuery = useQuery((b) => b.listRequests(), []);

  const teams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);
  const athletes = useMemo(() => athletesQuery.data ?? [], [athletesQuery.data]);
  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);

  const stats = useMemo(() => {
    const teamOfAthlete = new Map(athletes.map((a) => [a.id, a.teamId ?? '']));
    const athleteCount = new Map<string, number>();
    for (const teamId of teamOfAthlete.values()) {
      athleteCount.set(teamId, (athleteCount.get(teamId) ?? 0) + 1);
    }
    const pendingCount = new Map<string, number>();
    for (const request of requests) {
      if (request.status !== 'pending') continue;
      const teamId = teamOfAthlete.get(request.athleteId);
      if (teamId === undefined) continue;
      pendingCount.set(teamId, (pendingCount.get(teamId) ?? 0) + 1);
    }
    return { athleteCount, pendingCount };
  }, [athletes, requests]);

  const orphans = stats.athleteCount.get('') ?? 0;
  const loading = teamsQuery.loading && !teamsQuery.data;

  return (
    <Box sx={{ minHeight: '100vh' }}>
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
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Skill your Skills
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Chip
            size="small"
            variant="outlined"
            color={status === 'ready' ? 'success' : 'warning'}
            icon={status === 'ready' ? <CloudDoneIcon /> : <CloudOffIcon />}
            label={status === 'ready' ? 'Appwrite' : 'Lokal (Fallback)'}
          />
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          {status === 'fallback' && (
            <Alert severity="warning">
              Appwrite ist nicht erreichbar — die App läuft im lokalen Fallback (nur dieser Browser).
              {error ? ` Grund: ${error}` : ''}
            </Alert>
          )}

          <Box>
            <Typography variant="h4">Teams</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              Team auswählen, um Anfragen, Athleten und Skill-Trees zu bearbeiten.
            </Typography>
          </Box>

          {loading && <CircularProgress />}

          {!loading && teams.length === 0 && (
            <Alert severity="info">
              Noch keine Teams. Lege sie in der Appwrite Console an: Datenbank{' '}
              <strong>skillyourskills</strong> → Tabelle <strong>teams</strong> → Zeile hinzufügen.
              Spalten: <code>name</code> (Pflicht), <code>description</code>, <code>emoji</code>,{' '}
              <code>accentColor</code> (Hex, z. B. <code>#38bdf8</code>).
            </Alert>
          )}

          <Stack
            direction="row"
            useFlexGap
            spacing={2}
            sx={{
              flexWrap: 'wrap',
              '& > *': { width: { xs: '100%', sm: 'calc(50% - 8px)', lg: 'calc(33.333% - 11px)' } },
            }}
          >
            {teams.map((team) => (
              <TeamCard
                key={team.id}
                emoji={team.emoji}
                name={team.name}
                description={team.description}
                accentColor={team.accentColor}
                athletes={stats.athleteCount.get(team.id) ?? 0}
                pending={stats.pendingCount.get(team.id) ?? 0}
                onOpen={() => navigate(coachPath(team.id))}
              />
            ))}

            {orphans > 0 && (
              <TeamCard
                emoji="❓"
                name="Ohne Team"
                description="Athleten, die noch keinem Team zugeordnet sind"
                accentColor="#6b7280"
                athletes={orphans}
                pending={stats.pendingCount.get('') ?? 0}
                onOpen={() => navigate(`/coach/${NO_TEAM_SEGMENT}`)}
              />
            )}
          </Stack>

          {!loading && teams.length > 0 && orphans === 0 && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.disabled' }}>
              <Badge color="default" variant="dot">
                <PersonOffIcon fontSize="small" />
              </Badge>
              <Typography variant="caption">Alle Athleten sind einem Team zugeordnet.</Typography>
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
