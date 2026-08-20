import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Box, Chip, Stack, Typography, alpha } from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import BoltIcon from '@mui/icons-material/Bolt';
import StarIcon from '@mui/icons-material/Star';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import { skillColors } from '../../theme';
import { NODE_HEIGHT, NODE_WIDTH } from '../../domain/layout';
import type { SkillNode, SkillState } from '../../domain/types';

export interface SkillNodeData extends Record<string, unknown> {
  skill: SkillNode;
  state: SkillState;
  mode: 'view' | 'edit';
  accentColor: string;
  branchSelected: boolean;
  /** Vom Coach fuer genau diesen Athleten empfohlen. */
  recommended?: boolean;
  /** Kam aus einem Template, ist aber inzwischen davon geloest. */
  detached?: boolean;
}

export type SkillFlowNode = Node<SkillNodeData, 'skill'>;

const stateIcon: Record<SkillState, typeof LockIcon> = {
  locked: LockIcon,
  available: BoltIcon,
  requested: HourglassTopIcon,
  done: CheckCircleIcon,
};

/** Empfehlungen bekommen bewusst eine eigene Farbe, keinen Zustandston. */
const RECOMMEND_COLOR = '#fbbf24';

const stateLabel: Record<SkillState, string> = {
  locked: 'Gesperrt',
  available: 'Offen',
  requested: 'Angefragt',
  done: 'Geschafft',
};

function SkillNodeCardInner({ data, selected }: NodeProps<SkillFlowNode>) {
  const { skill, state, mode, accentColor, branchSelected, recommended, detached } = data;
  const color = state === 'available' ? accentColor : skillColors[state];
  const Icon = stateIcon[state];
  const dim = state === 'locked' && mode === 'view';

  return (
    <Box
      sx={{
        width: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
        px: 1.75,
        py: 1.25,
        borderRadius: 3,
        position: 'relative',
        cursor: 'pointer',
        color: 'text.primary',
        opacity: dim ? 0.55 : 1,
        border: `2px solid ${alpha(color, selected || branchSelected ? 1 : 0.6)}`,
        background: `linear-gradient(160deg, ${alpha(color, 0.22)}, rgba(19,26,42,0.95))`,
        boxShadow:
          state === 'done'
            ? `0 0 22px ${alpha(color, 0.55)}`
            : state === 'available'
              ? `0 0 18px ${alpha(color, 0.35)}`
              : `0 6px 18px rgba(0,0,0,0.45)`,
        outline: branchSelected
          ? `2px dashed ${alpha('#fff', 0.6)}`
          : recommended
            ? `2px solid ${alpha(RECOMMEND_COLOR, 0.85)}`
            : 'none',
        outlineOffset: 3,
        transition: 'transform .15s ease, box-shadow .2s ease, opacity .2s ease',
        '&:hover': { transform: 'translateY(-2px)' },
        // Der Puls laeuft ueber die Deckkraft eines Pseudo-Elements. Eine
        // animierte box-shadow wuerde jeden Frame ein Repaint ausloesen —
        // mit 20 Knoten auf dem Handy spuerbar; opacity bleibt beim Compositor.
        ...(state === 'available' && {
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: -2,
            borderRadius: 'inherit',
            boxShadow: `0 0 26px ${alpha(color, 0.65)}`,
            pointerEvents: 'none',
            willChange: 'opacity',
            animation: 'skillPulse 2.4s ease-in-out infinite',
          },
          '@keyframes skillPulse': {
            '0%, 100%': { opacity: 0.35 },
            '50%': { opacity: 1 },
          },
        }),
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: color, width: 8, height: 8 }} />
      {recommended && (
        <Box
          title="Vom Coach empfohlen"
          sx={{
            position: 'absolute',
            top: -9,
            right: -9,
            width: 24,
            height: 24,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: RECOMMEND_COLOR,
            color: '#1c1917',
            boxShadow: `0 0 12px ${alpha(RECOMMEND_COLOR, 0.8)}`,
          }}
        >
          <StarIcon sx={{ fontSize: 15 }} />
        </Box>
      )}
      {mode === 'edit' && detached && (
        <Box
          title="Vom Template gelöst — Änderungen am Template kommen hier nicht mehr an"
          sx={{ position: 'absolute', bottom: -8, right: -8, color: 'warning.main', lineHeight: 0 }}
        >
          <LinkOffIcon sx={{ fontSize: 16 }} />
        </Box>
      )}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Box sx={{ fontSize: 26, lineHeight: 1 }}>{skill.emoji || '⭐'}</Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.25 }} noWrap={false}>
            {skill.title}
          </Typography>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.75 }}>
            <Chip
              size="small"
              icon={<Icon sx={{ fontSize: 15 }} />}
              label={mode === 'edit' ? `${skill.xp} XP` : stateLabel[state]}
              sx={{
                height: 22,
                bgcolor: alpha(color, 0.18),
                color,
                border: `1px solid ${alpha(color, 0.5)}`,
                '& .MuiChip-icon': { color },
              }}
            />
            {mode === 'view' && (
              <Typography variant="caption" color="text.secondary">
                {skill.xp} XP
              </Typography>
            )}
          </Stack>
        </Box>
      </Stack>
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: color, width: 8, height: 8 }}
      />
    </Box>
  );
}

export const SkillNodeCard = memo(SkillNodeCardInner);
