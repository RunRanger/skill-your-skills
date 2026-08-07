import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  AppBar,
  Alert,
  Badge,
  Box,
  Chip,
  Container,
  Stack,
  Tab,
  Tabs,
  Toolbar,
  Typography,
  alpha,
} from '@mui/material';
import SportsGymnasticsIcon from '@mui/icons-material/SportsGymnastics';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';

const TABS = [
  { label: 'Anfragen', path: '/coach' },
  { label: 'Athleten', path: '/coach/athleten' },
  { label: 'Templates', path: '/coach/templates' },
];

export function CoachLayout() {
  const location = useLocation();
  const { status, error } = useBackend();
  const requests = useQuery((b) => b.listRequests(), []);
  const pending = (requests.data ?? []).filter((r) => r.status === 'pending').length;

  const active = TABS.reduce(
    (best, tab, index) =>
      location.pathname === tab.path || (tab.path !== '/coach' && location.pathname.startsWith(tab.path))
        ? index
        : best,
    0,
  );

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
          <Chip size="small" label="Coach" color="primary" variant="outlined" />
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
          {TABS.map((tab) => (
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
          <Outlet />
        </Stack>
      </Container>
    </Box>
  );
}
