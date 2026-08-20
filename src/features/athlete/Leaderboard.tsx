import { useMemo } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
  alpha,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { AvatarView } from '../../components/avatar/AvatarView';
import { BannerSurface } from '../../components/banner/BannerSurface';
import { useQuery } from '../../data/hooks';
import { leaderboardSize, resolveBanner } from '../../domain/cosmetics';
import { rankAthletes, type RankedAthlete } from '../../domain/leaderboard';
import type { Team } from '../../domain/types';

/** Farben fuer die ersten drei Plaetze — Gold, Silber, Bronze. */
const MEDAL = ['#fbbf24', '#cbd5e1', '#d97706'];

function Row({ entry, team, highlight }: { entry: RankedAthlete; team: Team | null; highlight: boolean }) {
  const { athlete, rank, level, xp, doneCount, totalCount } = entry;
  const banner = resolveBanner(athlete.bannerId ?? '', level, team);
  const medal = rank <= 3 ? MEDAL[rank - 1] : null;

  return (
    <BannerSurface
      banner={banner}
      scrim={0.45}
      sx={{
        borderRadius: 3,
        border: highlight ? '2px solid' : '1px solid',
        borderColor: highlight ? 'primary.main' : alpha('#fff', 0.1),
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', p: 1.25 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            bgcolor: medal ? alpha(medal, 0.25) : alpha('#fff', 0.08),
            border: `2px solid ${medal ? medal : alpha('#fff', 0.2)}`,
            fontWeight: 900,
          }}
        >
          {rank}
        </Box>

        <AvatarView avatar={athlete.avatar} size={46} ringColor={athlete.accentColor} />

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 700, textShadow: '0 1px 4px rgba(0,0,0,.7)' }}>
            {athlete.name}
          </Typography>
          <Typography variant="caption" sx={{ textShadow: '0 1px 4px rgba(0,0,0,.7)' }}>
            Level {level} · {doneCount}/{totalCount} Skills · {banner.label}
          </Typography>
        </Box>

        <Chip size="small" label={`${xp} XP`} sx={{ bgcolor: alpha('#0b0f1a', 0.6) }} />
      </Stack>
    </BannerSurface>
  );
}

export interface LeaderboardProps {
  open: boolean;
  onClose: () => void;
  teamId: string;
  team: Team | null;
  /** Eigene Athleten-ID — die Zeile wird hervorgehoben. */
  ownId: string;
}

export function Leaderboard({ open, onClose, teamId, team, ownId }: LeaderboardProps) {
  const athletesQuery = useQuery(
    (b) => (open ? b.listAthletes({ teamId }) : Promise.resolve([])),
    [teamId, open],
  );

  const ranked = useMemo(() => rankAthletes(athletesQuery.data ?? []), [athletesQuery.data]);
  const size = leaderboardSize(team);
  const top = ranked.slice(0, size);
  /** Wer es nicht in die Liste schafft, sieht wenigstens den eigenen Platz. */
  const own = ranked.find((e) => e.athlete.id === ownId);
  const ownOutside = own && !top.some((e) => e.athlete.id === ownId) ? own : null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <EmojiEventsIcon color="warning" />
          <Box sx={{ flex: 1 }}>Rangliste</Box>
          <Typography variant="body2" color="text.secondary">
            Top {size}
          </Typography>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        {athletesQuery.loading && !athletesQuery.data && <CircularProgress />}

        {!athletesQuery.loading && ranked.length === 0 && (
          <Typography color="text.secondary">Noch keine Athleten in diesem Team.</Typography>
        )}

        <Stack spacing={1}>
          {top.map((entry) => (
            <Row
              key={entry.athlete.id}
              entry={entry}
              team={team}
              highlight={entry.athlete.id === ownId}
            />
          ))}
        </Stack>

        {ownOutside && (
          <>
            <Divider sx={{ my: 1.5 }}>
              <Typography variant="caption" color="text.secondary">
                dein Platz
              </Typography>
            </Divider>
            <Row entry={ownOutside} team={team} highlight />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
