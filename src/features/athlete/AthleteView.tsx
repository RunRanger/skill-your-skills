import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Typography,
  alpha,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import BoltIcon from '@mui/icons-material/Bolt';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import { computeProgress } from '../../domain/graph';
import type { SkillNode, SkillRequest } from '../../domain/types';
import { SkillTreeCanvas } from '../../components/tree/SkillTreeCanvas';
import { useCelebration } from '../../celebration/celebrationContext';
import { LevelBadge } from './LevelBadge';
import { SkillDialog } from './SkillDialog';

export function AthleteView() {
  const { token = '' } = useParams();
  const { backend, reload } = useBackend();
  const { celebrate } = useCelebration();

  const athleteQuery = useQuery(
    (b) => (token ? b.getAthleteByToken(token) : Promise.resolve(null)),
    [token],
  );
  const athlete = athleteQuery.data;

  const requestsQuery = useQuery(
    (b) => (athlete ? b.listRequests({ athleteId: athlete.id }) : Promise.resolve([])),
    [athlete?.id],
  );
  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);

  const progress = useMemo(
    () => (athlete ? computeProgress(athlete, requests) : null),
    [athlete, requests],
  );

  const [selected, setSelected] = useState<SkillNode | null>(null);
  const knownCompleted = useRef<Set<string> | null>(null);

  // Neu bestaetigte Skills erkennen -> Konfetti, Feuerwerk, Ode an die Freude.
  useEffect(() => {
    if (!athlete) return;
    const ids = Object.keys(athlete.completed).filter((id) =>
      athlete.graph.nodes.some((n) => n.id === id),
    );
    if (knownCompleted.current === null) {
      knownCompleted.current = new Set(ids);
      return;
    }
    const added = ids.filter((id) => !knownCompleted.current!.has(id));
    if (!added.length) return;
    knownCompleted.current = new Set(ids);
    const skill = athlete.graph.nodes.find((n) => n.id === added[added.length - 1]);
    celebrate({ skillTitle: skill?.title ?? 'Neuer Skill', newLevel: ids.length + 1 });
  }, [athlete, celebrate]);

  const openRequestFor = useCallback(
    (nodeId: string): SkillRequest | null =>
      requests.find((r) => r.nodeId === nodeId && r.status === 'pending') ?? null,
    [requests],
  );

  const handleRequest = useCallback(
    async (skill: SkillNode, message: string) => {
      if (!athlete) return;
      await backend.createRequest({
        athleteId: athlete.id,
        athleteName: athlete.name,
        nodeId: skill.id,
        nodeTitle: skill.title,
        message,
      });
      reload();
    },
    [athlete, backend, reload],
  );

  const handleWithdraw = useCallback(
    async (request: SkillRequest) => {
      await backend.withdrawRequest(request.id);
      reload();
    },
    [backend, reload],
  );

  if (athleteQuery.loading && !athlete) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!athlete || !progress) {
    return (
      <Box sx={{ p: 4, maxWidth: 640, mx: 'auto' }}>
        <Alert severity="error" sx={{ mt: 8 }}>
          Kein Athlet zu diesem Link gefunden. Frag deinen Coach nach einem neuen Link.
        </Alert>
      </Box>
    );
  }

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const nextSkill = athlete.graph.nodes.find((n) => progress.states[n.id] === 'available');
  const percent = progress.totalCount ? (progress.doneCount / progress.totalCount) * 100 : 0;

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', p: { xs: 1.5, md: 2.5 }, gap: 2 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          borderRadius: 4,
          border: `1px solid ${alpha('#fff', 0.09)}`,
          background: `linear-gradient(120deg, ${alpha(athlete.accentColor, 0.28)}, rgba(19,26,42,0.9))`,
        }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} sx={{ alignItems: { md: 'center' } }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
            <Avatar
              sx={{
                width: 62,
                height: 62,
                fontSize: 30,
                bgcolor: alpha(athlete.accentColor, 0.3),
                border: `2px solid ${alpha(athlete.accentColor, 0.8)}`,
              }}
            >
              {athlete.emoji || '🏅'}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h5" noWrap>
                {athlete.name}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: 0.75 }} useFlexGap>
                <Chip
                  size="small"
                  icon={<EmojiEventsIcon />}
                  label={`${progress.doneCount} / ${progress.totalCount} Skills`}
                />
                <Chip size="small" icon={<BoltIcon />} label={`${progress.xp} XP`} />
                {pendingCount > 0 && (
                  <Chip
                    size="small"
                    color="warning"
                    icon={<HourglassTopIcon />}
                    label={`${pendingCount} Anfrage${pendingCount > 1 ? 'n' : ''} offen`}
                  />
                )}
              </Stack>
            </Box>
          </Stack>

          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Typography variant="caption" color="text.secondary">
              {nextSkill ? `Als Nächstes: ${nextSkill.emoji} ${nextSkill.title}` : 'Alles freigeschaltet — stark!'}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={percent}
              sx={{
                mt: 0.75,
                height: 10,
                borderRadius: 5,
                bgcolor: alpha('#fff', 0.1),
                '& .MuiLinearProgress-bar': {
                  borderRadius: 5,
                  backgroundImage: `linear-gradient(90deg, ${athlete.accentColor}, #fbbf24)`,
                },
              }}
            />
          </Box>

          <LevelBadge level={progress.level} accentColor={athlete.accentColor} />
        </Stack>
      </Paper>

      <Box sx={{ flex: 1, minHeight: 0 }}>
        <SkillTreeCanvas
          graph={athlete.graph}
          mode="view"
          states={progress.states}
          accentColor={athlete.accentColor}
          onSkillClick={setSelected}
          fitViewKey={athlete.id}
        />
      </Box>

      <SkillDialog
        open={Boolean(selected)}
        skill={selected}
        state={selected ? progress.states[selected.id] ?? 'locked' : 'locked'}
        athlete={athlete}
        openRequest={selected ? openRequestFor(selected.id) : null}
        onClose={() => setSelected(null)}
        onRequest={handleRequest}
        onWithdraw={handleWithdraw}
      />
    </Box>
  );
}
