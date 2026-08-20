import { Box, Button, Stack, Typography, alpha, keyframes } from '@mui/material';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';

const popIn = keyframes`
  0%   { transform: scale(0.2) rotate(-12deg); opacity: 0; filter: blur(14px); }
  55%  { transform: scale(1.18) rotate(3deg);  opacity: 1; filter: blur(0); }
  75%  { transform: scale(0.94) rotate(-1deg); }
  100% { transform: scale(1) rotate(0deg); }
`;

const shine = keyframes`
  0%   { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const ring = keyframes`
  0%   { transform: scale(0.2); opacity: 0.9; }
  100% { transform: scale(2.6); opacity: 0; }
`;

export type OverlayPhase = 'reveal' | 'fly';

export interface LevelUpOverlayProps {
  phase: OverlayPhase;
  skillTitle: string;
  /** Level vor der Bestaetigung — gleich `newLevel`, wenn es nicht gereicht hat. */
  fromLevel: number;
  newLevel: number;
  xpGained: number;
  /** Verschiebung zum Level-Badge im Header (fuer die Flugphase). */
  flyTo: { dx: number; dy: number } | null;
  contentRef: React.Ref<HTMLDivElement>;
  audioBlocked: boolean;
  onEnableAudio: () => void;
}

export function LevelUpOverlay({
  phase,
  skillTitle,
  fromLevel,
  newLevel,
  xpGained,
  flyTo,
  contentRef,
  audioBlocked,
  onEnableAudio,
}: LevelUpOverlayProps) {
  const flying = phase === 'fly' && flyTo;
  const levelUp = newLevel > fromLevel;
  // Ein Skill kann mehrere Level auf einmal bringen — oder keins. Beides soll
  // sich feiern lassen, nur eben nicht mit derselben Ansage.
  const levelSpan = newLevel - fromLevel;

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 1999,
        display: 'grid',
        placeItems: 'center',
        pointerEvents: 'none',
        background:
          phase === 'reveal'
            ? 'radial-gradient(circle at 50% 45%, rgba(124,77,255,0.35), rgba(3,6,15,0.88) 65%)'
            : 'transparent',
        transition: 'background .5s ease',
      }}
    >
      {phase === 'reveal' && (
        <Box
          sx={{
            position: 'absolute',
            width: 420,
            height: 420,
            borderRadius: '50%',
            border: '3px solid rgba(255,255,255,0.55)',
            animation: `${ring} 1.6s ease-out infinite`,
          }}
        />
      )}

      <Box
        ref={contentRef}
        sx={{
          textAlign: 'center',
          transform: flying
            ? `translate(${flyTo.dx}px, ${flyTo.dy}px) scale(0.12)`
            : 'translate(0px, 0px) scale(1)',
          opacity: flying ? 0.25 : 1,
          transition: 'transform .75s cubic-bezier(.55,-0.25,.7,1), opacity .75s ease-in',
          willChange: 'transform, opacity',
        }}
      >
        <Stack spacing={1} sx={{ alignItems: 'center', animation: `${popIn} .9s cubic-bezier(.2,1.2,.3,1)` }}>
          <Typography
            variant="h5"
            sx={{ letterSpacing: '.35em', color: alpha('#fff', 0.75), textTransform: 'uppercase' }}
          >
            Skill bestätigt
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 800, maxWidth: 720, px: 2 }}>
            {skillTitle}
          </Typography>
          <Typography
            sx={{
              mt: 2,
              fontSize: { xs: 96, sm: 168 },
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: '-0.04em',
              backgroundImage:
                'linear-gradient(90deg,#fbbf24,#ffffff,#7c4dff,#38bdf8,#fbbf24)',
              backgroundSize: '200% auto',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              animation: `${shine} 2.4s linear infinite`,
              // Kleiner Blurradius: ein weicher Textschatten ueber 100+ px Schrift
              // ist auf Mobilgeraeten teuer, weil er jeden Frame neu gemalt wird.
              textShadow: '0 0 24px rgba(124,77,255,0.55)',
            }}
          >
            {levelUp ? `LVL ${newLevel}` : `+${xpGained}`}
          </Typography>
          <Typography variant="h6" sx={{ color: alpha('#fff', 0.8), letterSpacing: '.2em' }}>
            {levelUp
              ? levelSpan > 1
                ? `${levelSpan} LEVEL AUF EINMAL!`
                : 'LEVEL UP!'
              : 'XP GESAMMELT!'}
          </Typography>
        </Stack>
      </Box>

      {audioBlocked && phase === 'reveal' && (
        <Button
          variant="contained"
          startIcon={<VolumeUpIcon />}
          onClick={onEnableAudio}
          sx={{ position: 'absolute', bottom: 48, pointerEvents: 'auto' }}
        >
          Ode an die Freude abspielen
        </Button>
      )}
    </Box>
  );
}
