import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Link,
  Stack,
  TextField,
  Typography,
  alpha,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import InboxIcon from '@mui/icons-material/Inbox';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import type { SkillRequest } from '../../domain/types';
import { useTeamContext } from './teamRouting';

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'gerade eben';
  if (minutes < 60) return `vor ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `vor ${hours} h`;
  return new Date(iso).toLocaleDateString('de-DE');
}

function RequestCard({
  request,
  onResolve,
}: {
  request: SkillRequest;
  onResolve: (id: string, decision: 'approved' | 'rejected', note: string) => Promise<void>;
}) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'approved' | 'rejected' | null>(null);

  const resolve = async (decision: 'approved' | 'rejected') => {
    setBusy(decision);
    try {
      await onResolve(request.id, decision, note.trim());
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardContent>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
          <Avatar sx={{ bgcolor: alpha('#7c4dff', 0.3) }}>{request.athleteName.charAt(0) || '?'}</Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {request.athleteName} — {request.nodeTitle}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              angefragt {timeAgo(request.createdAt)}
            </Typography>
            {request.message && (
              <Typography sx={{ mt: 1, fontStyle: 'italic' }} color="text.secondary">
                „{request.message}“
              </Typography>
            )}
          </Box>
          <Stack spacing={1} sx={{ minWidth: { md: 300 } }}>
            <TextField
              size="small"
              label="Notiz (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Stack direction="row" spacing={1}>
              <Button
                fullWidth
                variant="contained"
                color="success"
                startIcon={<CheckIcon />}
                disabled={busy !== null}
                onClick={() => resolve('approved')}
              >
                Bestätigen
              </Button>
              <Button
                variant="outlined"
                color="error"
                startIcon={<CloseIcon />}
                disabled={busy !== null}
                onClick={() => resolve('rejected')}
              >
                Ablehnen
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function RequestsPage() {
  const { backend, reload } = useBackend();
  const { teamId, base } = useTeamContext();

  const athletesQuery = useQuery((b) => b.listAthletes({ teamId }), [teamId]);
  const athleteIds = useMemo(
    () => (athletesQuery.data ?? []).map((a) => a.id),
    [athletesQuery.data],
  );
  const requestsQuery = useQuery((b) => b.listRequests({ athleteIds }), [athleteIds.join('|')]);
  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);

  const pending = requests.filter((r) => r.status === 'pending');
  const history = requests.filter((r) => r.status !== 'pending').slice(0, 25);
  const athletes = athletesQuery.data ?? [];

  const handleResolve = async (id: string, decision: 'approved' | 'rejected', note: string) => {
    await backend.resolveRequest(id, decision, note);
    reload();
  };

  if (requestsQuery.loading && !requestsQuery.data) {
    return <CircularProgress />;
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h5">Offene Anfragen</Typography>

      {pending.length === 0 && (
        <Alert severity="info" icon={<InboxIcon />}>
          Keine offenen Anfragen.
          {athletes.length === 0 && (
            <>
              {' '}
              Leg zuerst einen{' '}
              <Link component={RouterLink} to={`${base}/athleten`}>
                Athleten
              </Link>{' '}
              an und schick ihm seinen Link.
            </>
          )}
        </Alert>
      )}

      {pending.map((request) => (
        <RequestCard key={request.id} request={request} onResolve={handleResolve} />
      ))}

      {history.length > 0 && (
        <>
          <Divider sx={{ mt: 2 }} />
          <Typography variant="h6" color="text.secondary">
            Verlauf
          </Typography>
          <Stack spacing={1}>
            {history.map((request) => (
              <Stack
                key={request.id}
                direction="row"
                spacing={1.5}
               
                sx={{ alignItems: 'center', px: 1.5, py: 1, borderRadius: 2, bgcolor: alpha('#fff', 0.03) }}
              >
                <Chip
                  size="small"
                  color={request.status === 'approved' ? 'success' : 'default'}
                  label={request.status === 'approved' ? 'bestätigt' : 'abgelehnt'}
                />
                <Typography sx={{ flex: 1, minWidth: 0 }} noWrap>
                  {request.athleteName} — {request.nodeTitle}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {request.resolvedAt ? timeAgo(request.resolvedAt) : ''}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}
