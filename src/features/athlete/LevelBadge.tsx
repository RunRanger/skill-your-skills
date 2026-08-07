import { useEffect, useRef } from 'react';
import { Box, Typography, alpha, keyframes } from '@mui/material';
import { useCelebration } from '../../celebration/celebrationContext';

const impact = keyframes`
  0%   { transform: scale(1); }
  12%  { transform: scale(2.1) rotate(-8deg); filter: brightness(3) saturate(2); }
  30%  { transform: scale(0.7) rotate(6deg); }
  50%  { transform: scale(1.35) rotate(-3deg); }
  70%  { transform: scale(0.92); }
  100% { transform: scale(1) rotate(0); }
`;

const shockwave = keyframes`
  0%   { transform: scale(0.6); opacity: 0.85; border-width: 6px; }
  100% { transform: scale(3.4); opacity: 0; border-width: 1px; }
`;

export function LevelBadge({ level, accentColor }: { level: number; accentColor: string }) {
  const { frozenLevel, badgeExploding, registerBadge } = useCelebration();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerBadge(ref.current);
    return () => registerBadge(null);
  }, [registerBadge]);

  const displayLevel = frozenLevel ?? level;

  return (
    <Box sx={{ position: 'relative', display: 'inline-flex' }}>
      {badgeExploding && (
        <Box
          sx={{
            position: 'absolute',
            inset: -8,
            borderRadius: '50%',
            border: `6px solid ${alpha('#fff', 0.9)}`,
            animation: `${shockwave} .8s ease-out forwards`,
            pointerEvents: 'none',
          }}
        />
      )}
      <Box
        ref={ref}
        sx={{
          width: 78,
          height: 78,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: `conic-gradient(from 210deg, ${accentColor}, #fbbf24, ${accentColor})`,
          boxShadow: `0 0 26px ${alpha(accentColor, 0.6)}`,
          border: `3px solid ${alpha('#fff', 0.25)}`,
          animation: badgeExploding ? `${impact} .85s cubic-bezier(.2,1.4,.4,1)` : 'none',
        }}
      >
        <Box
          sx={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            bgcolor: 'rgba(11,15,26,0.88)',
            display: 'grid',
            placeItems: 'center',
            lineHeight: 1,
          }}
        >
          <Typography variant="caption" sx={{ opacity: 0.7, mb: -0.5, letterSpacing: '.15em' }}>
            LVL
          </Typography>
          <Typography sx={{ fontSize: 26, fontWeight: 900, lineHeight: 1 }}>{displayLevel}</Typography>
        </Box>
      </Box>
    </Box>
  );
}
