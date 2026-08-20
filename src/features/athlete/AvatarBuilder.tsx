import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import { useTranslation } from 'react-i18next';
import { AvatarView } from '../../components/avatar/AvatarView';
import { BannerSurface } from '../../components/banner/BannerSurface';
import {
  AVATAR_CATEGORIES,
  AVATAR_PARTS,
  normalizeAvatar,
  type AvatarCategory,
  type AvatarPart,
} from '../../components/avatar/avatarParts';
import { BANNERS, isUnlocked, requiredLevel, resolveBanner } from '../../domain/cosmetics';
import type { Athlete, AvatarConfig, Team } from '../../domain/types';

type TabKey = AvatarCategory | 'banner';

export interface AvatarBuilderProps {
  open: boolean;
  onClose: () => void;
  athlete: Athlete;
  team: Team | null;
  level: number;
  onSave: (patch: { avatar: AvatarConfig; bannerId: string }) => Promise<void>;
}

function PartPreview({ part, base }: { part: AvatarPart; base: AvatarConfig }) {
  const preview = { ...base, [part.category]: part.id };
  return <AvatarView avatar={preview} size={54} ring={false} />;
}

export function AvatarBuilder({
  open,
  onClose,
  athlete,
  team,
  level,
  onSave,
}: AvatarBuilderProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<AvatarConfig>(() => normalizeAvatar(athlete.avatar));
  const [bannerId, setBannerId] = useState(athlete.bannerId ?? '');
  const [tab, setTab] = useState<TabKey>('skin');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(normalizeAvatar(athlete.avatar));
    setBannerId(athlete.bannerId ?? '');
    setTab('skin');
  }, [open, athlete]);

  const banner = useMemo(() => resolveBanner(bannerId, level, team), [bannerId, level, team]);

  const save = async () => {
    setSaving(true);
    try {
      await onSave({ avatar: draft, bannerId });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const tabs: { key: TabKey; label: string }[] = [
    ...AVATAR_CATEGORIES.map((c) => ({
      key: c as TabKey,
      label: t(`categories.${c}`, { defaultValue: c }),
    })),
    { key: 'banner', label: t('categories.banner', { defaultValue: 'Banner' }) },
  ];

  const lockedHint = (needed: number) => t('builder.lockedLevel', { level: needed, defaultValue: `Ab Level ${needed}` });

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>{t('builder.title', { defaultValue: 'Avatar & Banner' })}</DialogTitle>
      <DialogContent dividers>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
          <Stack spacing={1.5} sx={{ alignItems: 'center', minWidth: { md: 220 } }}>
            <BannerSurface
              banner={banner}
              sx={{ width: '100%', minWidth: 200, borderRadius: 3, p: 2 }}
            >
              <Box sx={{ display: 'grid', placeItems: 'center' }}>
                <AvatarView avatar={draft} size={132} ringColor={athlete.accentColor} />
              </Box>
            </BannerSurface>
            <Typography variant="body2" color="text.secondary">
              Level {level} · {t(`banners.${banner.id}`, { defaultValue: banner.label })}
            </Typography>
          </Stack>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Tabs
              value={tab}
              onChange={(_, v: TabKey) => setTab(v)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ mb: 2 }}
            >
              {tabs.map((tabItem) => (
                <Tab key={tabItem.key} value={tabItem.key} label={tabItem.label} />
              ))}
            </Tabs>

            {tab !== 'banner' && (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {AVATAR_PARTS[tab].toSorted().sort((a, b) => a.level - b.level).map((part) => {
                  const unlocked = isUnlocked(part, level, team);
                  const needed = requiredLevel(part, team);
                  const active = draft[tab] === part.id;
                  const labelText = t(`parts.${part.id}`, { defaultValue: part.label });
                  return (
                    <Tooltip
                      key={part.id}
                      title={unlocked ? labelText : `${labelText} — ${lockedHint(needed)}`}
                    >
                      <Box
                        onClick={() => unlocked && setDraft({ ...draft, [tab]: part.id })}
                        sx={{
                          position: 'relative',
                          borderRadius: 2,
                          p: 0.75,
                          cursor: unlocked ? 'pointer' : 'not-allowed',
                          border: '2px solid',
                          borderColor: active ? 'primary.main' : alpha('#fff', 0.1),
                          opacity: unlocked ? 1 : 0.4,
                          filter: unlocked ? 'none' : 'grayscale(1)',
                          textAlign: 'center',
                          width: 78,
                        }}
                      >
                        <PartPreview part={part} base={draft} />
                        <Typography variant="caption" noWrap sx={{ display: 'block', mt: 0.25 }}>
                          {labelText}
                        </Typography>
                        {!unlocked && (
                          <Box
                            sx={{
                              position: 'absolute',
                              inset: 0,
                              display: 'grid',
                              placeItems: 'center',
                              bgcolor: alpha('#000', 0.45),
                              borderRadius: 2,
                            }}
                          >
                            <Stack sx={{ alignItems: 'center' }}>
                              <LockIcon fontSize="small" />
                              <Typography variant="caption">Lvl {needed}</Typography>
                            </Stack>
                          </Box>
                        )}
                      </Box>
                    </Tooltip>
                  );
                })}
              </Stack>
            )}

            {tab === 'banner' && (
              <Stack spacing={1}>
                <Box
                  onClick={() => setBannerId('')}
                  sx={{
                    borderRadius: 2,
                    p: 1.25,
                    cursor: 'pointer',
                    border: '2px solid',
                    borderColor: bannerId === '' ? 'primary.main' : alpha('#fff', 0.1),
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Automatisch
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Immer das beste freigeschaltete Banner — wächst mit jedem Level mit.
                  </Typography>
                </Box>

                {BANNERS.map((b) => {
                  const unlocked = isUnlocked(b, level, team);
                  const needed = requiredLevel(b, team);
                  const active = bannerId === b.id;
                  const bannerLabel = t(`banners.${b.id}`, { defaultValue: b.label });
                  return (
                    <Box
                      key={b.id}
                      onClick={() => unlocked && setBannerId(b.id)}
                      sx={{
                        cursor: unlocked ? 'pointer' : 'not-allowed',
                        opacity: unlocked ? 1 : 0.5,
                        filter: unlocked ? 'none' : 'grayscale(0.7)',
                      }}
                    >
                      <BannerSurface
                        banner={b}
                        scrim={0.25}
                        sx={{
                          height: 56,
                          borderRadius: 2,
                          border: '2px solid',
                          borderColor: active ? 'primary.main' : alpha('#fff', 0.1),
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: 'center', height: 52, px: 1.5 }}
                        >
                          <Typography sx={{ fontWeight: 700, flex: 1, textShadow: '0 1px 4px rgba(0,0,0,.6)' }}>
                            {bannerLabel}
                          </Typography>
                          {unlocked ? (
                            <Chip size="small" label={`ab Lvl ${needed}`} />
                          ) : (
                            <Chip size="small" icon={<LockIcon />} label={`Level ${needed}`} />
                          )}
                        </Stack>
                      </BannerSurface>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          {t('builder.cancel', { defaultValue: 'Abbrechen' })}
        </Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          {t('builder.save', { defaultValue: 'Speichern' })}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
