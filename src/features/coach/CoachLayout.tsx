import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Alert,
  AppBar,
  Badge,
  Box,
  Button,
  Chip,
  Container,
  Stack,
  Tab,
  Tabs,
  Toolbar,
  Typography,
  alpha,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SportsGymnasticsIcon from '@mui/icons-material/SportsGymnastics';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import { NO_TEAM_SEGMENT, useTeamRoute } from './teamRouting';

export function CoachLayout() {
  const location = useLocation();
  const { status, error } = useBackend();
  const { segment, teamId, base } = useTeamRoute();
  const isOrphanBucket = segment === NO_TEAM_SEGMENT;

  const teamQuery = useQuery(
    (b) => (isOrphanBucket ? Promise.resolve(null) : b.getTeam(teamId)),
    [teamId, isOrphanBucket],
  );
  const team = teamQuery.data;

  // Anfragen dieses Teams — ueber seine Athleten, nicht ueber eine teamId an der Anfrage.
  const athletesQuery = useQuery((b) => b.listAthletes({ teamId }), [teamId]);
  const athleteIds = (athletesQuery.data ?? []).map((a) => a.id);
  const requestsQuery = useQuery(
    (b) => b.listRequests({ athleteIds }),
    [athleteIds.join('|')],
  );
  const pending = (requestsQuery.data ?? []).filter((r) => r.status === 'pending').length;

  const tabs = [
    { label: 'Anfragen', path: base },
    { label: 'Athleten', path: `${base}/athleten` },
    { label: 'Templates', path: `${base}/templates` },
  ];
  const active = tabs.reduce(
    (best, tab, index) =>
      location.pathname === tab.path || (tab.path !== base && location.pathname.startsWith(tab.path))
        ? index
        : best,
    0,
  );

  const teamName = isOrphanBucket ? 'Ohne Team' : (team?.name ?? '…');
  const teamEmoji = isOrphanBucket ? '❓' : (team?.emoji ?? '🏆');
  const notFound = !isOrphanBucket && !teamQuery.loading && !team;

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
        <Toolbar sx={{ gap: 1.5 }}>
          <SportsGymnasticsIcon color="primary" />
          <Button component={Link} to="/coach" size="small" startIcon={<ArrowBackIcon />} color="inherit">
            Teams
          </Button>
          <Typography variant="h6" sx={{ fontWeight: 800 }} noWrap>
            {teamEmoji} {teamName}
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
        <Tabs value={active} sx={{ px: 2 }}>
          {tabs.map((tab) => (
            <Tab
              key={tab.path}
              component={Link}
              to={tab.path}
              label={
                tab.label === 'Anfragen' && pending > 0 ? (
                  <Badge badgeContent={pending} color="warning" sx={{ pr: 1.5 }}>
                    {tab.label}
                  </Badge>
                ) : (
                  tab.label
                )
              }
            />
          ))}
        </Tabs>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Stack spacing={2}>
          {status === 'fallback' && (
            <Alert severity="warning">
              Appwrite ist nicht erreichbar — die App läuft im lokalen Fallback (nur dieser Browser).
              {error ? ` Grund: ${error}` : ''} Prüfe `.env` und führe `npm run setup:appwrite` aus.
            </Alert>
          )}
          {notFound ? (
            <Alert severity="error">
              Dieses Team gibt es nicht (mehr). Zurück zur{' '}
              <Link to="/coach">Teamübersicht</Link>.
            </Alert>
          ) : (
            <Outlet />
          )}
        </Stack>
      </Container>
    </Box>
  );
}
