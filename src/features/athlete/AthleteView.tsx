import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  LinearProgress,
  Stack,
  Typography,
  alpha,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import BoltIcon from '@mui/icons-material/Bolt';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import BrushIcon from '@mui/icons-material/Brush';
import { useBackend } from '../../data/backendContext';
import { useQuery } from '../../data/hooks';
import { computeProgress, levelForXp } from '../../domain/graph';
import { newlyUnlocked, resolveBanner } from '../../domain/cosmetics';
import { ALL_AVATAR_PARTS } from '../../components/avatar/avatarParts';
import { AvatarView } from '../../components/avatar/AvatarView';
import { BannerSurface } from '../../components/banner/BannerSurface';
import type { AvatarConfig, SkillNode, SkillRequest } from '../../domain/types';
import { SkillTreeCanvas } from '../../components/tree/SkillTreeCanvas';
import { useCelebration } from '../../celebration/celebrationContext';
import { AvatarBuilder } from './AvatarBuilder';
import { Leaderboard } from './Leaderboard';
import { LevelBadge } from './LevelBadge';
import { SkillDialog } from './SkillDialog';

export function AthleteView() {
  const { id = '' } = useParams();
  const { backend, reload } = useBackend();
  const { celebrate } = useCelebration();

  const athleteQuery = useQuery(
    (b) => (id ? b.getAthleteByLink(id) : Promise.resolve(null)),
    [id],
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

  /** Was der Coach dieser Person ans Herz gelegt hat — bekommt einen Stern. */
  const recommendedIds = useMemo(
    () => new Set(Object.keys(athlete?.recommended ?? {})),
    [athlete?.recommended],
  );

  // Das Team liefert die Spielregeln: Freischalt-Level und Ranglistengroesse.
  const teamQuery = useQuery(
    (b) => (athlete?.teamId ? b.getTeam(athlete.teamId) : Promise.resolve(null)),
    [athlete?.teamId],
  );
  const team = teamQuery.data ?? null;

  const [selected, setSelected] = useState<SkillNode | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  /** Letzter bekannter Stand — daraus ergibt sich, was neu dazukam. */
  const known = useRef<{ ids: Set<string>; xp: number } | null>(null);

  // Neu bestaetigte Skills erkennen -> Konfetti, Feuerwerk, Ode an die Freude.
  useEffect(() => {
    if (!athlete) return;
    const nodeById = new Map(athlete.graph.nodes.map((n) => [n.id, n]));
    const ids = Object.keys(athlete.completed).filter((id) => nodeById.has(id));
    const xp = ids.reduce((sum, id) => sum + (nodeById.get(id)?.xp || 0), 0);

    if (known.current === null) {
      known.current = { ids: new Set(ids), xp };
      return;
    }
    const added = ids.filter((id) => !known.current!.ids.has(id));
    const previousXp = known.current.xp;
    known.current = { ids: new Set(ids), xp };
    if (!added.length) return;

    const skill = nodeById.get(added[added.length - 1]);
    celebrate({
      skillTitle: skill?.title ?? 'Neuer Skill',
      fromLevel: levelForXp(previousXp),
      newLevel: levelForXp(xp),
      xpGained: xp - previousXp,
    });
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

  const handleAvatarSave = useCallback(
    async (patch: { avatar: AvatarConfig; bannerId: string }) => {
      if (!athlete) return;
      await backend.updateAthlete(athlete.id, patch);
      reload();
    },
    [athlete, backend, reload],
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
  // Der Balken zeigt den Weg zum naechsten Level — die Skillzahl steht als Chip
  // daneben, und seit die Level aus XP kommen ist das hier die eigentliche Kurve.
  const percent = (progress.xpIntoLevel / progress.xpForNextLevel) * 100;
  const xpToNext = progress.xpForNextLevel - progress.xpIntoLevel;

  const banner = resolveBanner(athlete.bannerId ?? '', progress.level, team);
  // Was genau mit diesem Level dazugekommen ist — Anlass fuer den Hinweis.
  const freshParts = newlyUnlocked(ALL_AVATAR_PARTS, progress.level, team);

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', p: { xs: 1.5, md: 2.5 }, gap: 2 }}>
      <BannerSurface
        banner={banner}
        scrim={0.5}
        sx={{
          p: { xs: 2, md: 2.5 },
          borderRadius: 4,
          border: `1px solid ${alpha('#fff', 0.09)}`,
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2.5}
          sx={{ position: 'relative', alignItems: { md: 'center' } }}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
            <Box
              onClick={() => setBuilderOpen(true)}
              sx={{ cursor: 'pointer', lineHeight: 0 }}
              title="Avatar bearbeiten"
            >
              <AvatarView avatar={athlete.avatar} size={62} ringColor={athlete.accentColor} />
            </Box>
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
            <Typography variant="caption" sx={{ display: 'block', mt: 0.25 }}>
              Noch {xpToNext} XP bis Level {progress.level + 1}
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

          <Stack spacing={1} sx={{ alignItems: 'center' }}>
            <LevelBadge level={progress.level} accentColor={athlete.accentColor} />
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<BrushIcon />}
                onClick={() => setBuilderOpen(true)}
                sx={{ bgcolor: alpha('#0b0f1a', 0.5) }}
              >
                Avatar
              </Button>
              {athlete.teamId && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<EmojiEventsIcon />}
                  onClick={() => setBoardOpen(true)}
                  sx={{ bgcolor: alpha('#0b0f1a', 0.5) }}
                >
                  Rangliste
                </Button>
              )}
            </Stack>
          </Stack>
        </Stack>

        {freshParts.length > 0 && (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ position: 'relative', flexWrap: 'wrap', mt: 1.5 }}
          >
            <Chip
              size="small"
              color="success"
              label={`Neu ab Level ${progress.level}: ${freshParts.map((p) => p.label).join(', ')}`}
              onClick={() => setBuilderOpen(true)}
            />
          </Stack>
        )}
      </BannerSurface>

      <Box sx={{ flex: 1, minHeight: 0 }}>
        <SkillTreeCanvas
          graph={athlete.graph}
          mode="view"
          states={progress.states}
          accentColor={athlete.accentColor}
          recommended={recommendedIds}
          onSkillClick={setSelected}
          fitViewKey={athlete.id}
        />
      </Box>

      <AvatarBuilder
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        athlete={athlete}
        team={team}
        level={progress.level}
        onSave={handleAvatarSave}
      />

      <Leaderboard
        open={boardOpen}
        onClose={() => setBoardOpen(false)}
        teamId={athlete.teamId}
        team={team}
        ownId={athlete.id}
      />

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
