import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Slider,
  Stack,
  TextField,
  Typography,
  alpha,
} from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import SaveIcon from '@mui/icons-material/Save';
import { AvatarView } from '../../components/avatar/AvatarView';
import { BannerSurface } from '../../components/banner/BannerSurface';
import {
  AVATAR_CATEGORIES,
  AVATAR_CATEGORY_LABEL,
  AVATAR_PARTS,
  type AvatarPart,
} from '../../components/avatar/avatarParts';
import { useBackend } from '../../data/backendContext';
import {
  BANNERS,
  MAX_LEADERBOARD_SIZE,
  MIN_LEADERBOARD_SIZE,
  leaderboardSize,
  type Banner,
  type Unlockable,
} from '../../domain/cosmetics';
import { useTeamContext } from './teamRouting';

/** Eine Zeile: Teil, Standardlevel und das eingestellte Level. */
function UnlockRow({
  item,
  preview,
  value,
  onChange,
}: {
  item: Unlockable;
  preview: React.ReactNode;
  value: number;
  onChange: (level: number) => void;
}) {
  const changed = value !== item.level;
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 0.5 }}>
      {preview}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" noWrap>
          {item.label}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Standard: Level {item.level}
        </Typography>
      </Box>
      {changed && <Chip size="small" color="warning" label="geändert" />}
      <TextField
        size="small"
        type="number"
        label="ab Level"
        value={value}
        onChange={(e) => onChange(Math.max(1, Math.round(Number(e.target.value) || 1)))}
        sx={{ width: 110 }}
        slotProps={{ htmlInput: { min: 1, max: 99 } }}
      />
    </Stack>
  );
}

/**
 * Spielregeln des Teams: wie viele Plaetze die Rangliste zeigt und ab welchem
 * Level es welches Avatarteil und Banner gibt. Beides liegt am Team, damit es
 * fuer alle Athleten gleich gilt.
 */
export function TeamSettingsPage() {
  const { backend, reload } = useBackend();
  const { team, teamId } = useTeamContext();

  const [size, setSize] = useState(5);
  const [unlocks, setUnlocks] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!team) return;
    setSize(leaderboardSize(team));
    setUnlocks({ ...(team.unlocks ?? {}) });
  }, [team]);

  const levelOf = (item: Unlockable) => unlocks[item.id] ?? item.level;

  const setLevel = (item: Unlockable, level: number) => {
    setSaved(false);
    setUnlocks((current) => {
      const next = { ...current };
      // Was dem Standard entspricht, wird gar nicht erst gespeichert.
      if (level === item.level) delete next[item.id];
      else next[item.id] = level;
      return next;
    });
  };

  const dirty = useMemo(() => {
    if (!team) return false;
    const originalUnlocks = team.unlocks ?? {};
    return (
      size !== leaderboardSize(team) ||
      JSON.stringify(Object.entries(unlocks).sort()) !==
        JSON.stringify(Object.entries(originalUnlocks).sort())
    );
  }, [team, size, unlocks]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await backend.updateTeam(teamId, { leaderboardSize: size, unlocks });
      reload();
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  if (!teamId) {
    return (
      <Alert severity="info">
        Der Sammelbereich „Ohne Team“ hat keine eigenen Einstellungen — die gehören zu einem Team.
      </Alert>
    );
  }

  const section = (key: string, title: string, hint: string, children: React.ReactNode) => (
    <Paper
      key={key}
      variant="outlined"
      sx={{ p: 2, borderRadius: 3, borderColor: alpha('#fff', 0.1) }}
    >
      <Typography variant="h6">{title}</Typography>
      <Typography variant="caption" color="text.secondary">
        {hint}
      </Typography>
      <Divider sx={{ my: 1.5 }} />
      {children}
    </Paper>
  );

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="h5" sx={{ flex: 1 }}>
          Einstellungen
        </Typography>
        {saved && !dirty && <Chip size="small" color="success" label="Gespeichert" />}
        {dirty && <Chip size="small" color="warning" label="Ungespeicherte Änderungen" />}
        <Button
          startIcon={<RestartAltIcon />}
          disabled={saving || !Object.keys(unlocks).length}
          onClick={() => {
            setUnlocks({});
            setSaved(false);
          }}
        >
          Alle zurücksetzen
        </Button>
        <Button variant="contained" startIcon={<SaveIcon />} disabled={!dirty || saving} onClick={save}>
          Speichern
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      {section(
        'rangliste',
        'Rangliste',
        'Wie viele Plätze die Athleten in ihrer Rangliste sehen.',
        <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
          <Slider
            value={size}
            min={MIN_LEADERBOARD_SIZE}
            max={MAX_LEADERBOARD_SIZE}
            step={1}
            marks
            valueLabelDisplay="auto"
            onChange={(_, v) => {
              setSize(v as number);
              setSaved(false);
            }}
            sx={{ flex: 1 }}
          />
          <Typography sx={{ fontWeight: 800, minWidth: 64 }}>Top {size}</Typography>
        </Stack>,
      )}

      {section(
        'banner',
        'Banner',
        'Ab welchem Level welches Banner freigeschaltet wird. Wer nichts auswählt, bekommt automatisch das jeweils beste.',
        <Stack divider={<Divider flexItem />}>
          {BANNERS.map((banner: Banner) => (
            <UnlockRow
              key={banner.id}
              item={banner}
              value={levelOf(banner)}
              onChange={(level) => setLevel(banner, level)}
              preview={
                <BannerSurface
                  banner={banner}
                  sx={{ width: 64, height: 34, borderRadius: 1.5, flexShrink: 0 }}
                />
              }
            />
          ))}
        </Stack>,
      )}

      {AVATAR_CATEGORIES.map((category) =>
        section(
          category,
          `Avatar — ${AVATAR_CATEGORY_LABEL[category]}`,
          'Ab welchem Level die Athleten dieses Teil auswählen können.',
          <Stack divider={<Divider flexItem />}>
            {AVATAR_PARTS[category].map((part: AvatarPart) => (
              <UnlockRow
                key={part.id}
                item={part}
                value={levelOf(part)}
                onChange={(level) => setLevel(part, level)}
                preview={
                  <AvatarView
                    avatar={{ [part.category]: part.id }}
                    size={38}
                    ring={false}
                  />
                }
              />
            ))}
          </Stack>,
        ),
      )}
    </Stack>
  );
}
