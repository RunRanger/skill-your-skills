import { Box, alpha } from '@mui/material';
import type { AvatarConfig } from '../../domain/types';
import { normalizeAvatar, partById, type AvatarCategory } from './avatarParts';

const DRAW_ORDER: AvatarCategory[] = [
  'background',
  'skin',
  'outfit',
  'face',
  'hair',
  'headgear',
  'accessory',
];

/** Zeichnet erst nach der `over`-Ebene — Muetzen sollen die Brauen verdecken. */
const ABOVE_HAIR: AvatarCategory[] = ['headgear', 'accessory'];

export interface AvatarViewProps {
  avatar?: Partial<AvatarConfig> | null;
  size?: number;
  ringColor?: string;
  ring?: boolean;
}

export function AvatarView({ avatar, size = 56, ringColor, ring = true }: AvatarViewProps) {
  const config = normalizeAvatar(avatar);
  const parts = DRAW_ORDER.map((category) => ({
    category,
    part: partById(category, config[category]),
  }));

  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flexShrink: 0,
        border: ring && ringColor ? `2px solid ${alpha(ringColor, 0.8)}` : 'none',
        bgcolor: '#0f172a',
        lineHeight: 0,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width="100%"
        height="100%"
        role="img"
        aria-label="Avatar"
        style={{ shapeRendering: 'geometricPrecision' }}
      >
        {/*
          Der Hintergrund fuellt die ganze Flaeche und muss deshalb zuerst
          liegen — sonst deckt er die `behind`-Ebenen (lange Haare, Umhang,
          Fluegel) wieder zu, die genau dazwischen gehoeren.
        */}
        {parts.map(
          ({ category, part }) =>
            category === 'background' && part?.render && <g key="bg">{part.render()}</g>,
        )}
        {parts.map(({ category, part }) => part?.behind && <g key={`b-${category}`}>{part.behind()}</g>)}
        {parts.map(
          ({ category, part }) =>
            category !== 'background' &&
            !ABOVE_HAIR.includes(category) &&
            part?.render && <g key={category}>{part.render()}</g>,
        )}
        {/* Brauen liegen ueber dem Pony, Muetzen und Masken wiederum darueber. */}
        {parts.map(({ category, part }) => part?.over && <g key={`o-${category}`}>{part.over()}</g>)}
        {parts.map(
          ({ category, part }) =>
            ABOVE_HAIR.includes(category) && part?.render && <g key={category}>{part.render()}</g>,
        )}
      </svg>
    </Box>
  );
}
