import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  LinearProgress,
  Popover,
  Stack,
  Tooltip,
  Typography,
  alpha,
  useMediaQuery,
} from '@mui/material';
import type { Theme } from '@mui/material/styles';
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
  const [xpAnchor, setXpAnchor] = useState<HTMLElement | null>(null);
  /**
   * Auf dem Handy ist der Baum die Hauptsache — die Kopfzeile schrumpft dort
   * auf zwei Zeilen: Name samt Level oben, Fortschritt darunter.
   */
  const compact = useMediaQuery((t: Theme) => t.breakpoints.down('md'));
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

  const actionSx = { bgcolor: alpha('#0b0f1a', 0.5) };

  /**
   * Die XP-Zahlen stehen nicht mehr dauerhaft im Banner, sondern hinter einem
   * Tipp auf das Level — auf dem Handy spart das eine ganze Zeile.
   */
  const levelBadge = (size?: number) => (
    <Box
      onClick={(e) => setXpAnchor(e.currentTarget)}
      sx={{ cursor: 'pointer', lineHeight: 0 }}
      title="XP anzeigen"
    >
      <LevelBadge level={progress.level} accentColor={athlete.accentColor} size={size} />
    </Box>
  );

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        p: { xs: 1, md: 2.5 },
        gap: { xs: 1, md: 2 },
      }}
    >
      <BannerSurface
        banner={banner}
        scrim={0.5}
        sx={{
          p: { xs: 1.25, md: 2.5 },
          borderRadius: { xs: 3, md: 4 },
          border: `1px solid ${alpha('#fff', 0.09)}`,
          flexShrink: 0,
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 1, md: 2.5 }}
          sx={{ position: 'relative', alignItems: { md: 'center' } }}
        >
          <Stack
            direction="row"
            spacing={{ xs: 1.25, md: 2 }}
            sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}
          >
            <Box
              onClick={() => setBuilderOpen(true)}
              sx={{ cursor: 'pointer', lineHeight: 0 }}
              title="Avatar bearbeiten"
            >
              <AvatarView
                avatar={athlete.avatar}
                size={compact ? 44 : 62}
                ringColor={athlete.accentColor}
              />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant={compact ? 'subtitle1' : 'h5'} noWrap sx={{ fontWeight: 700 }}>
                {athlete.name}
              </Typography>
              {compact ? (
                // Drei Chips passen auf einem Handy nicht nebeneinander und
                // brechen um — als Textzeile bleibt es bei einer Zeile.
                <Typography variant="caption" noWrap sx={{ display: 'block', opacity: 0.9 }}>
                  {progress.doneCount}/{progress.totalCount} Skills
                  {pendingCount > 0 && (
                    <Box component="span" sx={{ color: 'warning.main', fontWeight: 700 }}>
                      {' · '}
                      {pendingCount} offen
                    </Box>
                  )}
                </Typography>
              ) : (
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
              )}
            </Box>

            {compact && (
              <>
                <Tooltip title="Avatar bearbeiten">
                  <IconButton size="small" onClick={() => setBuilderOpen(true)} sx={actionSx}>
                    <BrushIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                {athlete.teamId && (
                  <Tooltip title="Rangliste">
                    <IconButton size="small" onClick={() => setBoardOpen(true)} sx={actionSx}>
                      <EmojiEventsIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
                {levelBadge(46)}
              </>
            )}
          </Stack>

          <Box sx={{ flex: 1, minWidth: { md: 200 } }}>
            {!compact && (
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                {nextSkill
                  ? `Als Nächstes: ${nextSkill.emoji} ${nextSkill.title}`
                  : 'Alles freigeschaltet — stark!'}
              </Typography>
            )}
            {/*
              Die Restangabe liegt im Balken statt darueber: sie kostet so keine
              eigene Zeile, und der Bezug zum Fortschritt ist unmittelbar.
            */}
            <Box sx={{ position: 'relative', mt: compact ? 0 : 0.75 }}>
              <LinearProgress
                variant="determinate"
                value={percent}
                sx={{
                  height: 18,
                  borderRadius: 9,
                  // Auf dem hellen Banner braucht die Schiene Kontrast, sonst
                  // verschwindet der Balken darin.
                  bgcolor: alpha('#0b0f1a', 0.55),
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 9,
                    backgroundImage: `linear-gradient(90deg, ${athlete.accentColor}, #fbbf24)`,
                  },
                }}
              />
              <Typography
                sx={{
                  position: 'absolute',
                  inset: 0,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '.01em',
                  // Der Text liegt mal auf der hellen Fuellung, mal auf der
                  // dunklen Schiene. Der enge Schatten legt sich wie eine
                  // Kontur um die Buchstaben und haelt sie auf beidem lesbar.
                  textShadow:
                    '0 0 4px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.95), 0 1px 2px rgba(0,0,0,0.95)',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Noch {xpToNext} XP bis Level {progress.level + 1}
              </Typography>
            </Box>
          </Box>

          {!compact && (
            <Stack spacing={1} sx={{ alignItems: 'center' }}>
              {levelBadge()}
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<BrushIcon />}
                  onClick={() => setBuilderOpen(true)}
                  sx={actionSx}
                >
                  Avatar
                </Button>
                {athlete.teamId && (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<EmojiEventsIcon />}
                    onClick={() => setBoardOpen(true)}
                    sx={actionSx}
                  >
                    Rangliste
                  </Button>
                )}
              </Stack>
            </Stack>
          )}
        </Stack>

        {!compact && freshParts.length > 0 && (
          <Box sx={{ position: 'relative', mt: 1.5 }}>
            <Chip
              size="small"
              color="success"
              sx={{ maxWidth: '100%' }}
              label={`Neu ab Level ${progress.level}: ${freshParts.map((p) => p.label).join(', ')}`}
              onClick={() => setBuilderOpen(true)}
            />
          </Box>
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

      <Popover
        open={Boolean(xpAnchor)}
        anchorEl={xpAnchor}
        onClose={() => setXpAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Stack spacing={0.75} sx={{ p: 2, minWidth: 220 }}>
          <Typography variant="subtitle2">Level {progress.level}</Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
            <Typography sx={{ fontSize: 26, fontWeight: 800, lineHeight: 1 }}>
              {progress.xp}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              XP gesammelt
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={percent}
            sx={{
              height: 8,
              borderRadius: 4,
              bgcolor: alpha('#fff', 0.1),
              '& .MuiLinearProgress-bar': {
                borderRadius: 4,
                backgroundImage: `linear-gradient(90deg, ${athlete.accentColor}, #fbbf24)`,
              },
            }}
          />
          <Typography variant="body2" color="text.secondary">
            Noch {xpToNext} XP bis Level {progress.level + 1}
          </Typography>
          {nextSkill && (
            <Typography variant="caption" color="text.secondary">
              Als Nächstes: {nextSkill.emoji} {nextSkill.title}
            </Typography>
          )}
          {freshParts.length > 0 && (
            <Chip
              size="small"
              color="success"
              sx={{ mt: 0.5 }}
              label={`${freshParts.length} neue Avatarteile ab Level ${progress.level}`}
              onClick={() => {
                setXpAnchor(null);
                setBuilderOpen(true);
              }}
            />
          )}
        </Stack>
      </Popover>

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
