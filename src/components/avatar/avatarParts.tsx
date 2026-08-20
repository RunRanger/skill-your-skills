import type { ReactNode } from 'react';
import type { Unlockable } from '../../domain/cosmetics';
import type { AvatarConfig } from '../../domain/types';

export type AvatarCategory =
  | 'background'
  | 'skin'
  | 'outfit'
  | 'face'
  | 'hair'
  | 'headgear'
  | 'accessory';

export interface AvatarPart extends Unlockable {
  category: AvatarCategory;
  render?: () => ReactNode;
  behind?: () => ReactNode;
  /**
   * Liegt ueber Haar, aber unter Kopfbedeckung — genau wie im Manga, wo die
   * Brauen durch den Pony hindurch gezeichnet werden. Ohne das verschwindet
   * bei fast jeder Frisur der halbe Gesichtsausdruck.
   */
  over?: () => ReactNode;
}

export const AVATAR_CATEGORY_LABEL: Record<AvatarCategory, string> = {
  background: 'Hintergrund',
  skin: 'Hautton',
  outfit: 'Kleidung',
  face: 'Gesicht',
  hair: 'Haare',
  headgear: 'Kopf',
  accessory: 'Zubehör',
};

export const AVATAR_CATEGORIES: AvatarCategory[] = [
  'skin',
  'face',
  'hair',
  'outfit',
  'headgear',
  'accessory',
  'background',
];

const INK = '#18110e';

const HEAD_PATH =
  'M50 14 C33 14 23 26 23 40.5 C23 50.5 27 58 34.5 64 L47 71.5 C49 72.7 51 72.7 53 71.5 L65.5 64 C73 58 77 50.5 77 40.5 C77 26 67 14 50 14 Z';

/**
 * Animierte Ebene im Avatar-Hintergrund. Das Datenattribut markiert sie fuer
 * `index.css`, das bei `prefers-reduced-motion` alle Bewegung abschaltet;
 * `transform-box: view-box` legt den Drehpunkt auf die Mitte des Kreises.
 */
function motion(animation: string, children: ReactNode) {
  return (
    <g
      data-avatar-motion=""
      style={{ animation, transformOrigin: '50px 50px', transformBox: 'view-box' }}
    >
      {children}
    </g>
  );
}

/** Gleichmaessig verteilte Strahlen — Basis fuer Speedlines und Manga-Burst. */
function rays(count: number, fill: string, width = 5, inner = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i * 360) / count;
    return (
      <path
        key={a}
        d={`M50 50 L${50 - width} ${inner - 40} L${50 + width} ${inner - 40} Z`}
        fill={fill}
        transform={`rotate(${a} 50 50)`}
      />
    );
  });
}

/** Sternenfeld fuer die kosmischen Hintergruende. */
function stars(seed: readonly (readonly [number, number, number])[], fill = '#ffffff') {
  return seed.map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={fill} />);
}

export const BACKGROUNDS: readonly AvatarPart[] = [
  {
    id: 'bg-slate',
    label: 'Schiefer',
    level: 1,
    category: 'background',
    render: () => (
      <>
        <defs>
          <linearGradient id="bg-slate-g" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-slate-g)" />
        {motion(
          'av-drift 16s ease-in-out infinite',
          <ellipse cx={50} cy={22} rx={46} ry={20} fill="#64748b" opacity={0.22} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-sky',
    label: 'Himmel',
    level: 1,
    category: 'background',
    render: () => (
      <>
        <defs>
          <linearGradient id="bg-sky-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-sky-g)" />
        {motion(
          'av-drift 11s ease-in-out infinite',
          <g fill="#ffffff" opacity={0.55}>
            <ellipse cx={26} cy={26} rx={13} ry={6} />
            <ellipse cx={35} cy={22} rx={9} ry={5} />
            <ellipse cx={72} cy={44} rx={11} ry={5} />
          </g>,
        )}
        {motion(
          'av-drift 17s ease-in-out infinite reverse',
          <ellipse cx={58} cy={68} rx={16} ry={6} fill="#ffffff" opacity={0.3} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-rose',
    label: 'Rosé',
    level: 1,
    category: 'background',
    render: () => (
      <>
        <defs>
          <radialGradient id="bg-rose-g" cx="0.4" cy="0.3" r="0.9">
            <stop offset="0%" stopColor="#fda4af" />
            <stop offset="100%" stopColor="#9d174d" />
          </radialGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-rose-g)" />
        {motion(
          'av-breathe 7s ease-in-out infinite',
          <g fill="#ffe4e6" opacity={0.4}>
            <circle cx={24} cy={70} r={9} />
            <circle cx={78} cy={30} r={7} />
            <circle cx={62} cy={82} r={5} />
          </g>,
        )}
      </>
    ),
  },
  {
    id: 'bg-sunset',
    label: 'Abendrot',
    level: 1,
    category: 'background',
    render: () => (
      <>
        <defs>
          <linearGradient id="bg-sunset-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#312e81" />
            <stop offset="55%" stopColor="#db2777" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-sunset-g)" />
        {motion(
          'av-breathe 6s ease-in-out infinite',
          <circle cx={50} cy={74} r={24} fill="#fde047" opacity={0.55} />,
        )}
        {motion(
          'av-rise 9s linear infinite',
          <g fill="#fef3c7" opacity={0.5}>
            <rect x={16} y={58} width={68} height={1.6} rx={0.8} />
            <rect x={24} y={70} width={52} height={1.4} rx={0.7} />
            <rect x={30} y={84} width={40} height={1.2} rx={0.6} />
          </g>,
        )}
      </>
    ),
  },
  {
    id: 'bg-mint',
    label: 'Minze',
    level: 3,
    category: 'background',
    render: () => (
      <>
        <defs>
          <linearGradient id="bg-mint-g" x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="100%" stopColor="#065f46" />
          </linearGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-mint-g)" />
        {motion(
          'av-rise 7s linear infinite',
          <g fill="#ecfdf5" opacity={0.45}>
            <circle cx={22} cy={80} r={5} />
            <circle cx={44} cy={92} r={3.4} />
            <circle cx={68} cy={78} r={6} />
            <circle cx={84} cy={94} r={4} />
            <circle cx={56} cy={68} r={2.6} />
          </g>,
        )}
        {motion(
          'av-pulse 4s ease-in-out infinite',
          <circle cx={50} cy={50} r={40} fill="none" stroke="#a7f3d0" strokeWidth={2} opacity={0.4} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-rays',
    label: 'Speedlines',
    level: 5,
    category: 'background',
    render: () => (
      <>
        <rect width={100} height={100} fill="#0f172a" />
        {motion('av-spin 26s linear infinite', <g opacity={0.55}>{rays(16, '#38bdf8', 4)}</g>)}
        {motion('av-spin-back 17s linear infinite', <g opacity={0.35}>{rays(10, '#f8fafc', 2.4)}</g>)}
        {motion(
          'av-breathe 3.4s ease-in-out infinite',
          <circle cx={50} cy={50} r={22} fill="#0ea5e9" opacity={0.35} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-manga-burst',
    label: 'Manga-Explosion',
    level: 7,
    category: 'background',
    render: () => (
      <>
        <rect width={100} height={100} fill="#f8fafc" />
        {motion('av-spin 30s linear infinite', <g>{rays(18, '#18110e', 6)}</g>)}
        {motion(
          'av-breathe 1.8s ease-in-out infinite',
          <circle cx={50} cy={50} r={26} fill="#f8fafc" />,
        )}
        {motion(
          'av-pulse 1.8s ease-in-out infinite',
          <circle cx={50} cy={50} r={30} fill="none" stroke="#18110e" strokeWidth={2.4} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-circuit',
    label: 'Platine',
    level: 9,
    category: 'background',
    render: () => (
      <>
        <rect width={100} height={100} fill="#022c22" />
        <g stroke="#34d399" strokeWidth={2.2} fill="none" opacity={0.8}>
          <path d="M0 14 H14 V44 H4 V78 H26 V100" />
          <path d="M100 20 H86 V50 H96 V82 H74 V100" />
          <path d="M22 0 V10 H40 M78 0 V10 H60" />
        </g>
        {motion(
          'av-twinkle 2.2s ease-in-out infinite',
          <g fill="#a7f3d0">
            <circle cx={14} cy={44} r={3.4} />
            <circle cx={86} cy={50} r={3.4} />
            <circle cx={26} cy={92} r={3} />
            <circle cx={74} cy={92} r={3} />
          </g>,
        )}
        {motion(
          'av-fall 3.6s linear infinite',
          <rect x={0} y={0} width={100} height={5} fill="#6ee7b7" opacity={0.5} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-gold',
    label: 'Goldkreis',
    level: 12,
    category: 'background',
    render: () => (
      <>
        <defs>
          <radialGradient id="bg-gold-g" cx="0.5" cy="0.4" r="0.8">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-gold-g)" />
        {motion(
          'av-spin 14s linear infinite',
          <circle
            cx={50}
            cy={50}
            r={36}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={5}
            strokeDasharray="14 9"
          />,
        )}
        {motion(
          'av-spin-back 22s linear infinite',
          <circle
            cx={50}
            cy={50}
            r={45}
            fill="none"
            stroke="#fef3c7"
            strokeWidth={2.4}
            strokeDasharray="5 7"
          />,
        )}
        {motion(
          'av-sweep 3.6s ease-in-out infinite',
          <rect x={40} y={-20} width={16} height={140} fill="#ffffff" opacity={0.32} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-lightning',
    label: 'Gewitterfront',
    level: 14,
    category: 'background',
    render: () => (
      <>
        <defs>
          <linearGradient id="bg-lightning-g" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-lightning-g)" />
        {motion(
          'av-drift 13s ease-in-out infinite',
          <g fill="#475569" opacity={0.95}>
            <ellipse cx={26} cy={22} rx={24} ry={11} />
            <ellipse cx={74} cy={16} rx={20} ry={9} />
            <ellipse cx={18} cy={78} rx={20} ry={9} />
          </g>,
        )}
        {motion(
          'av-flicker 4.2s linear infinite',
          <>
            <rect width={100} height={100} fill="#bfdbfe" opacity={0.25} />
            <path
              d="M56 8 L38 48 L50 48 L34 92 L70 42 L56 42 L70 8 Z"
              fill="#fef08a"
              stroke="#ffffff"
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </>,
        )}
      </>
    ),
  },
  {
    id: 'bg-nebula',
    label: 'Nebel',
    level: 18,
    category: 'background',
    render: () => (
      <>
        <defs>
          <radialGradient id="bg-nebula-g" cx="0.35" cy="0.3" r="0.9">
            <stop offset="0%" stopColor="#6d28d9" />
            <stop offset="60%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-nebula-g)" />
        {motion(
          'av-breathe 9s ease-in-out infinite',
          <g opacity={0.55}>
            <ellipse cx={30} cy={64} rx={30} ry={16} fill="#7c3aed" />
            <ellipse cx={72} cy={34} rx={24} ry={13} fill="#0ea5e9" />
          </g>,
        )}
        {motion(
          'av-twinkle 3s ease-in-out infinite',
          <g>
            {stars([
              [16, 22, 1.4],
              [40, 12, 1.1],
              [66, 20, 1.5],
              [86, 46, 1.2],
              [24, 84, 1.3],
              [58, 90, 1.1],
              [90, 76, 1.4],
            ])}
          </g>,
        )}
        {motion('av-spin 40s linear infinite', <g opacity={0.25}>{rays(6, '#c4b5fd', 3)}</g>)}
      </>
    ),
  },
  {
    id: 'bg-vortex',
    label: 'Sog',
    level: 21,
    category: 'background',
    render: () => (
      <>
        <rect width={100} height={100} fill="#0b1020" />
        {motion(
          'av-spin 8s linear infinite',
          <g fill="none" stroke="#22d3ee" strokeWidth={7} strokeLinecap="round" opacity={0.85}>
            <path d="M50 4 C24 8 6 28 4 54" />
            <path d="M50 4 C24 8 6 28 4 54" transform="rotate(120 50 50)" />
            <path d="M50 4 C24 8 6 28 4 54" transform="rotate(240 50 50)" />
          </g>,
        )}
        {motion(
          'av-spin-back 5s linear infinite',
          <circle
            cx={50}
            cy={50}
            r={44}
            fill="none"
            stroke="#a855f7"
            strokeWidth={7}
            strokeDasharray="9 13"
            opacity={0.8}
          />,
        )}
        {motion(
          'av-pulse 2.4s ease-in-out infinite',
          <circle cx={50} cy={50} r={33} fill="none" stroke="#e0f2fe" strokeWidth={3} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-inferno',
    label: 'Inferno',
    level: 24,
    category: 'background',
    render: () => (
      <>
        <defs>
          <linearGradient id="bg-inferno-g" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#facc15" />
            <stop offset="45%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#450a0a" />
          </linearGradient>
        </defs>
        <rect width={100} height={100} fill="url(#bg-inferno-g)" />
        {motion(
          'av-rise 2.6s linear infinite',
          <g fill="#fde047" opacity={0.75}>
            <circle cx={18} cy={88} r={3.2} />
            <circle cx={38} cy={104} r={2.4} />
            <circle cx={62} cy={92} r={3.6} />
            <circle cx={82} cy={106} r={2.8} />
            <circle cx={50} cy={78} r={2} />
          </g>,
        )}
        {motion(
          'av-breathe 1.6s ease-in-out infinite',
          <path
            d="M50 96 C34 84 30 66 40 50 C42 60 46 64 50 66 C48 50 56 38 68 30 C64 44 70 52 74 62 C80 76 70 90 50 96 Z"
            fill="#fb923c"
            opacity={0.65}
          />,
        )}
        {motion(
          'av-pulse 1.6s ease-in-out infinite',
          <ellipse cx={50} cy={98} rx={44} ry={18} fill="#fef08a" opacity={0.6} />,
        )}
      </>
    ),
  },
  {
    id: 'bg-prism',
    label: 'Prisma',
    level: 28,
    category: 'background',
    render: () => (
      <>
        <rect width={100} height={100} fill="#020617" />
        {motion(
          'av-spin 12s linear infinite',
          <g opacity={0.9}>
            <path d="M50 50 L20 -12 L80 -12 Z" fill="#f43f5e" />
            <path d="M50 50 L20 -12 L80 -12 Z" fill="#f59e0b" transform="rotate(60 50 50)" />
            <path d="M50 50 L20 -12 L80 -12 Z" fill="#22c55e" transform="rotate(120 50 50)" />
            <path d="M50 50 L20 -12 L80 -12 Z" fill="#06b6d4" transform="rotate(180 50 50)" />
            <path d="M50 50 L20 -12 L80 -12 Z" fill="#6366f1" transform="rotate(240 50 50)" />
            <path d="M50 50 L20 -12 L80 -12 Z" fill="#d946ef" transform="rotate(300 50 50)" />
          </g>,
        )}
        {motion(
          'av-hue 6s linear infinite',
          <circle cx={50} cy={50} r={50} fill="none" stroke="#ffffff" strokeWidth={6} opacity={0.25} />,
        )}
        {motion(
          'av-breathe 3s ease-in-out infinite',
          <circle cx={50} cy={50} r={17} fill="#020617" opacity={0.75} />,
        )}
      </>
    ),
  },
];

function skinPart(id: string, label: string, tone: string, shade: string, level = 1): AvatarPart {
  return {
    id,
    label,
    level,
    category: 'skin',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M42.5 56 H57.5 V73 Q50 80 42.5 73 Z" fill={shade} stroke={INK} strokeWidth={1.8} />
        <path d="M44 67 Q50 72 56 67" stroke={shade} strokeWidth={2} fill="none" />
        <ellipse cx={23.5} cy={44.5} rx={3.5} ry={6.2} fill={tone} stroke={INK} strokeWidth={1.6} />
        <path d="M22.5 42 Q25 44.5 22.5 47" stroke={shade} strokeWidth={1.2} fill="none" />
        <ellipse cx={76.5} cy={44.5} rx={3.5} ry={6.2} fill={tone} stroke={INK} strokeWidth={1.6} />
        <path d="M77.5 42 Q75 44.5 77.5 47" stroke={shade} strokeWidth={1.2} fill="none" />
        <path d={HEAD_PATH} fill={tone} stroke={INK} strokeWidth={2} />
        <path
          d="M62 17 C71 23 77 31 77 40.5 C77 50.5 73 58 65.5 64 C60.5 68 55 70 50 71.5 C59 64 65.5 52 65.5 39 C65.5 29.5 64 21.5 62 17 Z"
          fill={shade}
          opacity={0.38}
        />
        <path d="M44 58 Q 50 63 56 58 Q 50 60.5 44 58 Z" fill={shade} opacity={0.6} />
      </g>
    ),
  };
}

export const SKINS: readonly AvatarPart[] = [
  skinPart('skin-pale', 'Anime-Porzellan', '#fff1e6', '#f3d3bd', 1),
  skinPart('skin-1', 'Hell', '#fbe0c8', '#e8bd9a', 1),
  skinPart('skin-2', 'Sand', '#f3c9a3', '#d9a479', 1),
  skinPart('skin-sun', 'Sonnig', '#eebc89', '#cb9661', 1),
  skinPart('skin-3', 'Gold', '#dfa268', '#bd814a', 1),
  skinPart('skin-4', 'Bronze', '#b87844', '#94592e', 1),
  skinPart('skin-5', 'Braun', '#8d5733', '#6d4023', 1),
  skinPart('skin-6', 'Dunkel', '#5f3a24', '#472914', 1),
];

/**
 * Augen im Shonen-Stil (One Piece / Bleach): mandelfoermig, aussen spitz
 * hochgezogen, mit schwerer Wimpernkante oben und einer hohen Iris, die vom
 * Lid angeschnitten wird. Alle Gesichter — auch Feuer-, Stern- und
 * Hollow-Augen — bauen auf dieser einen Geometrie auf, damit die Silhouette
 * ueber jede Variante gleich bleibt.
 */
const EYE = { left: 38.5, right: 61.5, y: 46, w: 8.6, up: 8.2, down: 6.2 };

interface EyeGeom {
  /** -1 links, +1 rechts — spiegelt Winkel, Wimpern und Glanzlichter. */
  out: number;
  /** Aeusserer (spitz, hochgezogen) und innerer Augenwinkel. */
  ox: number;
  oy: number;
  ix: number;
  iy: number;
  up: number;
  /** Umriss, Unterlid und die fette Wimpernkante als fertige Pfade. */
  shape: string;
  lower: string;
  lid: string;
  clipId: string;
}

/**
 * `narrow` schliesst das Lid: 0 ist weit offen, 4 fast zugekniffen, negative
 * Werte reissen die Augen auf. Die Clip-ID haengt nur an der Geometrie —
 * gleiche Augen teilen sie sich also gefahrlos, auch wenn mehrere Avatare
 * gleichzeitig im Dokument stehen.
 */
function eyeGeom(cx: number, narrow = 0): EyeGeom {
  const out = cx < 50 ? -1 : 1;
  const up = EYE.up - narrow;
  const down = EYE.down - narrow * 0.55;
  const ox = cx + EYE.w * out;
  const ix = cx - EYE.w * out;
  const oy = EYE.y - 2.6 + narrow * 0.45;
  const iy = EYE.y + 1.8 - narrow * 0.35;
  const tx = cx + EYE.w * 0.22 * out;
  const bx = cx - EYE.w * 0.12 * out;
  const ty = EYE.y - up * 2;
  const by = EYE.y + down * 2;
  return {
    out,
    ox,
    oy,
    ix,
    iy,
    up,
    shape: `M${ox} ${oy} Q ${tx} ${ty} ${ix} ${iy} Q ${bx} ${by} ${ox} ${oy} Z`,
    lower: `M${ix} ${iy} Q ${bx} ${by} ${ox} ${oy}`,
    lid: `M${ox + 2 * out} ${oy - 2.2} Q ${tx} ${ty - 1.8} ${ix} ${iy - 0.7} Q ${tx} ${ty + 1.4} ${ox} ${oy + 1.1} Z`,
    clipId: `eye-${Math.round(cx * 10)}-${Math.round(narrow * 10)}`,
  };
}

/** Zwei Wimpernspitzen am aeusseren Winkel. */
function lashTips(g: EyeGeom) {
  return (
    <g stroke={INK} strokeWidth={2.3} strokeLinecap="round" fill="none">
      <path d={`M${g.ox + 1.4 * g.out} ${g.oy - 2.6} l ${5.4 * g.out} -4.4`} />
      <path d={`M${g.ox + 2.2 * g.out} ${g.oy + 0.6} l ${5.8 * g.out} -1.6`} />
    </g>
  );
}

/**
 * Weisses, Lidschatten, Unterlid und Wimpernkante. Den Innenraum (Iris,
 * Flammen, Sterne) liefert der Aufrufer; er wird an der Mandelform
 * beschnitten, damit das Lid ihn oben wie in jedem Manga abschneidet.
 */
function eyeFrame(g: EyeGeom, inner: ReactNode, o: { sclera?: string; lashes?: boolean } = {}) {
  const cx = (g.ox + g.ix) / 2;
  return (
    <>
      <defs>
        <clipPath id={g.clipId}>
          <path d={g.shape} />
        </clipPath>
      </defs>
      <path d={g.shape} fill={o.sclera ?? '#fcfdff'} />
      <g clipPath={`url(#${g.clipId})`}>
        {inner}
        <ellipse cx={cx} cy={EYE.y - g.up} rx={EYE.w} ry={g.up * 0.7} fill={INK} opacity={0.17} />
      </g>
      <path d={g.lower} fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" opacity={0.85} />
      <path d={g.shape} fill="none" stroke={INK} strokeWidth={1.4} />
      <path d={g.lid} fill={INK} />
      {o.lashes && lashTips(g)}
    </>
  );
}

interface EyeOptions {
  iris: string;
  /** Hellerer Ton fuer die untere Iris-Haelfte, wo das Licht auftrifft. */
  irisSecondary?: string;
  lashes?: boolean;
  narrow?: number;
  glow?: boolean;
}

function animeEye(cx: number, o: EyeOptions) {
  const narrow = o.narrow ?? 0;
  const g = eyeGeom(cx, narrow);
  const iris2 = o.irisSecondary ?? o.iris;
  const cy = EYE.y + 0.8;
  const rx = 7;
  const ry = 8.6 - narrow * 0.45;

  return (
    <g key={cx}>
      {eyeFrame(
        g,
        <>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={o.iris} />
          <ellipse cx={cx} cy={cy + 3.6} rx={rx * 0.95} ry={ry * 0.58} fill={iris2} />
          <ellipse cx={cx} cy={cy + 6.2} rx={rx * 0.68} ry={ry * 0.3} fill="#ffffff" opacity={0.34} />
          <g stroke={INK} strokeWidth={0.9} strokeLinecap="round" opacity={0.26}>
            {[-4.8, -2.4, 0, 2.4, 4.8].map((dx) => (
              <line key={dx} x1={cx + dx * 0.3} y1={cy + 1.4} x2={cx + dx} y2={cy + ry * 0.92} />
            ))}
          </g>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.7} />
          <ellipse cx={cx} cy={cy + 0.4} rx={2.7} ry={4.4 - narrow * 0.3} fill={INK} />
          {o.glow && <ellipse cx={cx} cy={cy + 0.4} rx={1.4} ry={2.6} fill="#fde047" opacity={0.9} />}
          <circle cx={cx + 3 * g.out} cy={cy - 4} r={2.7} fill="#ffffff" />
          <circle cx={cx - 2.6 * g.out} cy={cy + 4.4} r={1.5} fill="#ffffff" opacity={0.9} />
          <circle cx={g.ix - 1.5 * g.out} cy={g.iy - 2.2} r={1.4} fill="#f6a5a5" opacity={0.7} />
        </>,
        { lashes: o.lashes },
      )}
    </g>
  );
}

/** Zugekniffenes Freudenauge — kraeftiger Bogen mit Wimpernspitze. */
function happyEye(cx: number) {
  const out = cx < 50 ? -1 : 1;
  const w = EYE.w;
  return (
    <g key={cx} stroke={INK} fill="none" strokeLinecap="round">
      <path
        d={`M${cx - w} ${EYE.y + 3.4} Q ${cx + w * 0.18 * out} ${EYE.y - 11} ${cx + w} ${EYE.y + 3.4}`}
        strokeWidth={3.6}
      />
      <path d={`M${cx + w * out} ${EYE.y + 3.4} l ${4.6 * out} -4.6`} strokeWidth={2.4} />
      <path
        d={`M${cx - w * 0.5} ${EYE.y + 6} Q ${cx} ${EYE.y + 2.4} ${cx + w * 0.5} ${EYE.y + 6}`}
        strokeWidth={1.3}
        opacity={0.55}
      />
    </g>
  );
}

/** Ruhig geschlossenes Auge — flacher Bogen nach unten. */
function calmEye(cx: number) {
  const out = cx < 50 ? -1 : 1;
  const w = EYE.w;
  return (
    <g key={cx} stroke={INK} fill="none" strokeLinecap="round">
      <path d={`M${cx - w} ${EYE.y - 2} Q ${cx + w * 0.2 * out} ${EYE.y + 7.5} ${cx + w} ${EYE.y - 2}`} strokeWidth={3.2} />
      <path d={`M${cx + w * out} ${EYE.y - 2} l ${4.2 * out} -3.6`} strokeWidth={2.2} />
    </g>
  );
}

/**
 * Brauen als spitz zulaufende Tuschestriche: dick an der Nasenwurzel, feine
 * Spitze nach aussen. `tilt` senkt das innere Ende (Wut), `lift` hebt beide.
 */
function brows(tilt: number, lift = 0, weight = 2.9) {
  const base = 32.5 - lift;
  const one = (cx: number, out: number) => {
    const ix = cx - 6.2 * out;
    const ox = cx + 9.4 * out;
    const iy = base + tilt;
    const oy = base - tilt;
    const mx = cx + 0.4 * out;
    const my = base - 4.4;
    return (
      <path
        key={cx}
        d={
          `M${ix} ${iy - weight * 0.75} Q ${mx} ${my - weight * 0.6} ${ox} ${oy + 0.4} ` +
          `Q ${mx} ${my + weight * 0.95} ${ix} ${iy + weight * 0.75} Z`
        }
        fill={INK}
      />
    );
  };
  return (
    <>
      {one(EYE.left, -1)}
      {one(EYE.right, 1)}
    </>
  );
}

const nose = (
  <g>
    <path d="M49.4 53.5 L52.4 57.2 L49.2 58.2" fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx={50.8} cy={57.8} rx={1.6} ry={0.8} fill={INK} opacity={0.18} />
  </g>
);

function blush(heavy = false) {
  const opacity = heavy ? 0.55 : 0.38;
  return (
    <g>
      <ellipse cx={30.5} cy={56} rx={6.2} ry={3.2} fill="#fb7185" opacity={opacity} />
      <ellipse cx={69.5} cy={56} rx={6.2} ry={3.2} fill="#fb7185" opacity={opacity} />
      <g stroke="#e11d48" strokeWidth={1.1} strokeLinecap="round" opacity={0.45}>
        <path d="M27.5 54.5 L32.5 57.5 M30 53.5 L35 56.5" />
        <path d="M67.5 53.5 L72.5 56.5 M65 54.5 L70 57.5" />
      </g>
    </g>
  );
}

/** Beide Augen mit demselben Sonderinhalt — spart die Wiederholung je Gesicht. */
function bothEyes(
  narrow: number,
  inner: (cx: number, g: EyeGeom) => ReactNode,
  o: { sclera?: string; lashes?: boolean } = {},
) {
  return [EYE.left, EYE.right].map((cx) => {
    const g = eyeGeom(cx, narrow);
    return <g key={cx}>{eyeFrame(g, inner(cx, g), o)}</g>;
  });
}

export const FACES: readonly AvatarPart[] = [
  {
    id: 'face-friendly',
    label: 'Shonen-Held',
    level: 1,
    category: 'face',
    over: () => brows(-1.5, 1),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#1d4ed8', irisSecondary: '#60a5fa', lashes: true })}
        {animeEye(EYE.right, { iris: '#1d4ed8', irisSecondary: '#60a5fa', lashes: true })}
        {nose}
        {blush()}
        <path d="M44 62 Q 50 68.5 56 62" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        <path d="M47.5 66 Q 50 67.8 52.5 66" stroke="#fb7185" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'face-focused',
    label: 'Fokussiert',
    level: 1,
    category: 'face',
    over: () => brows(3.4, 0, 3.2),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#0369a1', irisSecondary: '#38bdf8', narrow: 2.4 })}
        {animeEye(EYE.right, { iris: '#0369a1', irisSecondary: '#38bdf8', narrow: 2.4 })}
        {nose}
        <path d="M43.5 63 L56.5 63" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        <path d="M48.5 65.8 L51.5 65.8" stroke={INK} strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />
      </>
    ),
  },
  {
    id: 'face-grin',
    label: 'Siegesgrinsen',
    level: 2,
    category: 'face',
    over: () => brows(-2.4, 2.4),
    render: () => (
      <>
        {happyEye(EYE.left)}
        {happyEye(EYE.right)}
        {nose}
        {blush()}
        <path d="M40.5 60.5 Q 50 72.5 59.5 60.5 Z" fill={INK} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M43 61.8 Q 50 65.2 57 61.8 Z" fill="#ffffff" />
        <path d="M45 67.5 Q 50 71.5 55 67.5 Z" fill="#f43f5e" />
      </>
    ),
  },
  {
    id: 'face-determined',
    label: 'Bleach-Entschlossen',
    level: 2,
    category: 'face',
    over: () => brows(4.6, -0.5, 3.4),
    render: () => (
      <>
        <path d="M48.2 35 L47.6 40 M51.8 35 L52.4 40" stroke={INK} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
        {animeEye(EYE.left, { iris: '#b45309', irisSecondary: '#fbbf24', narrow: 1.6 })}
        {animeEye(EYE.right, { iris: '#b45309', irisSecondary: '#fbbf24', narrow: 1.6 })}
        {nose}
        <path d="M41.5 61.5 L58.5 61.5 L56 66.5 L44 66.5 Z" fill={INK} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
        <path d="M42.8 62.8 L57.2 62.8" stroke="#ffffff" strokeWidth={2} />
        <path d="M46 61.5 L46 64 M50 61.5 L50 64 M54 61.5 L54 64" stroke="#cbd5e1" strokeWidth={1.1} />
      </>
    ),
  },
  {
    id: 'face-cool',
    label: 'Lässiger Rivale',
    level: 3,
    category: 'face',
    over: () => brows(2.2, -0.5, 3),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#0f766e', irisSecondary: '#2dd4bf', narrow: 3.6 })}
        {animeEye(EYE.right, { iris: '#0f766e', irisSecondary: '#2dd4bf', narrow: 3.6 })}
        {nose}
        <path d="M43.5 63.5 Q 50 65.5 57.5 60.5" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        <path d="M57.5 60.5 l 2.4 -1.2" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'face-wink',
    label: 'Anime-Zwinkern',
    level: 3,
    category: 'face',
    over: () => brows(-2, 2),
    render: () => (
      <>
        {happyEye(EYE.left)}
        {animeEye(EYE.right, { iris: '#7e22ce', irisSecondary: '#c084fc', lashes: true })}
        {nose}
        {blush()}
        <path d="M43.5 61.5 Q 50 68.5 56.5 61.5" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        <path
          d="M27 33 L28.6 37.4 L33 39 L28.6 40.6 L27 45 L25.4 40.6 L21 39 L25.4 37.4 Z"
          fill="#fbbf24"
          stroke={INK}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      </>
    ),
  },
  {
    id: 'face-smug',
    label: 'Schadenfroh',
    level: 4,
    category: 'face',
    over: () => brows(-1.2, 3.4, 2.6),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#4338ca', irisSecondary: '#818cf8', narrow: 4.2 })}
        {animeEye(EYE.right, { iris: '#4338ca', irisSecondary: '#818cf8', narrow: 4.2 })}
        {nose}
        <path d="M42.5 63.5 Q 52 68 59.5 59.5 L55.5 62 Z" fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
        <path d="M54.5 60.5 L58 62.5 L55.5 63.8 Z" fill="#ffffff" />
      </>
    ),
  },
  {
    id: 'face-fierce',
    label: 'Kampfschrei',
    level: 5,
    category: 'face',
    over: () => brows(5, -1.5, 3.6),
    render: () => (
      <>
        <path d="M47 33 L46.4 39 M53 33 L53.6 39" stroke={INK} strokeWidth={1.7} strokeLinecap="round" />
        {animeEye(EYE.left, { iris: '#be123c', irisSecondary: '#fb7185', narrow: 0.8 })}
        {animeEye(EYE.right, { iris: '#be123c', irisSecondary: '#fb7185', narrow: 0.8 })}
        {nose}
        <path
          d="M41.5 59.5 Q 50 57.5 58.5 59.5 Q 60.5 71.5 50 72.5 Q 39.5 71.5 41.5 59.5 Z"
          fill={INK}
          stroke={INK}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <path d="M43.5 61 Q 50 63.2 56.5 61 Z" fill="#ffffff" />
        <path d="M44.5 67.5 Q 50 71.5 55.5 67.5 Z" fill="#f43f5e" />
      </>
    ),
  },
  {
    id: 'face-fire',
    label: 'Feuerblick',
    level: 6,
    category: 'face',
    over: () => brows(4.5, -0.5, 3.4),
    render: () => (
      <>
        {bothEyes(0.8, (cx) => (
          <>
            <ellipse cx={cx} cy={EYE.y + 0.8} rx={6.5} ry={7.6} fill="#7c2d12" />
            <path
              d={`M${cx - 6.4} ${EYE.y + 9} Q ${cx - 3} ${EYE.y - 1} ${cx} ${EYE.y - 7} Q ${cx + 3} ${EYE.y - 1} ${cx + 6.4} ${EYE.y + 9} Z`}
              fill="#ea580c"
            />
            <path
              d={`M${cx - 4} ${EYE.y + 9} Q ${cx - 1.8} ${EYE.y + 1} ${cx} ${EYE.y - 3.5} Q ${cx + 1.8} ${EYE.y + 1} ${cx + 4} ${EYE.y + 9} Z`}
              fill="#facc15"
            />
            <circle cx={cx - 2.6} cy={EYE.y - 3} r={2.2} fill="#ffffff" opacity={0.9} />
          </>
        ))}
        {nose}
        <path d="M43 62.5 Q 50 68.5 57 62.5" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'face-star',
    label: 'Sternenaugen',
    level: 7,
    category: 'face',
    over: () => brows(-3, 3, 2.8),
    render: () => (
      <>
        {bothEyes(
          -0.8,
          (cx) => (
            <>
              <ellipse cx={cx} cy={EYE.y + 0.8} rx={7} ry={8.6} fill="#312e81" />
              <ellipse cx={cx} cy={EYE.y + 4} rx={7} ry={5.5} fill="#7c3aed" />
              <path
                d={
                  `M${cx} ${EYE.y - 7.6} L${cx + 2.3} ${EYE.y - 1.6} L${cx + 8.4} ${EYE.y - 0.6} ` +
                  `L${cx + 3.8} ${EYE.y + 3.4} L${cx + 5.4} ${EYE.y + 9.4} L${cx} ${EYE.y + 6.2} ` +
                  `L${cx - 5.4} ${EYE.y + 9.4} L${cx - 3.8} ${EYE.y + 3.4} L${cx - 8.4} ${EYE.y - 0.6} ` +
                  `L${cx - 2.3} ${EYE.y - 1.6} Z`
                }
                fill="#fbbf24"
                stroke="#f59e0b"
                strokeWidth={0.8}
              />
              <circle cx={cx - 2.4} cy={EYE.y - 2.4} r={1.9} fill="#ffffff" />
              <circle cx={cx + 2.8} cy={EYE.y + 3.4} r={1.2} fill="#ffffff" />
            </>
          ),
          { sclera: '#1e1b4b', lashes: true },
        )}
        {nose}
        {blush(true)}
        <path d="M42 60.5 Q 50 69.5 58 60.5 Z" fill={INK} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
        <path d="M44.5 62 Q 50 65 55.5 62 Z" fill="#ffffff" />
      </>
    ),
  },
  {
    id: 'face-sparkle',
    label: 'Bishonen-Glanz',
    level: 8,
    category: 'face',
    over: () => brows(-1.8, 1.5, 2.4),
    render: () => (
      <>
        {bothEyes(
          -1,
          (cx, g) => (
            <>
              <ellipse cx={cx} cy={EYE.y + 0.8} rx={7} ry={9} fill="#047857" />
              <ellipse cx={cx} cy={EYE.y + 4.4} rx={6.6} ry={5.8} fill="#34d399" />
              <ellipse cx={cx} cy={EYE.y + 7.4} rx={5} ry={2.8} fill="#a7f3d0" />
              <ellipse cx={cx} cy={EYE.y + 0.8} rx={7} ry={9} fill="none" stroke={INK} strokeWidth={1.3} opacity={0.6} />
              <ellipse cx={cx} cy={EYE.y + 1} rx={2.8} ry={4.6} fill={INK} />
              <circle cx={cx + 3.2 * g.out} cy={EYE.y - 3.4} r={3.1} fill="#ffffff" />
              <circle cx={cx - 3 * g.out} cy={EYE.y + 4.8} r={1.9} fill="#ffffff" />
              <circle cx={cx - 3.4 * g.out} cy={EYE.y - 1.8} r={1.2} fill="#ffffff" opacity={0.85} />
              <circle cx={cx + 3.6 * g.out} cy={EYE.y + 1.6} r={1} fill="#ffffff" opacity={0.85} />
            </>
          ),
          { lashes: true },
        )}
        {nose}
        {blush()}
        <path d="M45.5 62.5 Q 50 66.5 54.5 62.5" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <path d="M72 30 L73.4 33.6 L77 35 L73.4 36.4 L72 40 L70.6 36.4 L67 35 L70.6 33.6 Z" fill="#fef3c7" opacity={0.95} />
      </>
    ),
  },
  {
    id: 'face-tsundere',
    label: 'Schmollend',
    level: 9,
    category: 'face',
    over: () => brows(-1.5, 2.8, 2.6),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#be123c', irisSecondary: '#fb7185', narrow: 2, lashes: true })}
        {animeEye(EYE.right, { iris: '#be123c', irisSecondary: '#fb7185', narrow: 2, lashes: true })}
        {nose}
        {blush(true)}
        <path d="M43 63 Q 46.8 59.8 50 63.6 Q 53.2 59.8 57 63" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'face-chibi-joy',
    label: 'Chibi-Freude',
    level: 10,
    category: 'face',
    over: () => brows(-3.5, 3.4, 3),
    render: () => (
      <>
        <g stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M${EYE.left - 8.6} ${EYE.y + 4} L${EYE.left} ${EYE.y - 4.5} L${EYE.left + 8.6} ${EYE.y + 4}`} />
          <path d={`M${EYE.right - 8.6} ${EYE.y + 4} L${EYE.right} ${EYE.y - 4.5} L${EYE.right + 8.6} ${EYE.y + 4}`} />
        </g>
        {nose}
        {blush(true)}
        <path d="M42.5 62 Q 46.5 65.8 50 62 Q 53.5 65.8 57.5 62" stroke={INK} strokeWidth={2.8} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'face-zen',
    label: 'Meisterblick',
    level: 11,
    category: 'face',
    over: () => brows(1.2, 1.4, 2.6),
    render: () => (
      <>
        {calmEye(EYE.left)}
        {calmEye(EYE.right)}
        {nose}
        <path d="M45 62.5 Q 50 66 55 62.5" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'face-shadow',
    label: 'Schattenaugen',
    level: 13,
    category: 'face',
    over: () => brows(4.5, -0.5, 3.4),
    render: () => (
      <>
        <path d="M24 33 Q 50 39 76 33 L76 49 Q 50 56 24 49 Z" fill="#09090b" opacity={0.62} />
        {bothEyes(
          1.6,
          (cx) => (
            <>
              <ellipse cx={cx} cy={EYE.y + 0.8} rx={6.5} ry={7.4} fill="#450a0a" />
              <circle cx={cx} cy={EYE.y + 0.6} r={3.8} fill="#dc2626" />
              <circle cx={cx} cy={EYE.y + 0.6} r={1.7} fill="#fef08a" />
              <circle cx={cx} cy={EYE.y + 0.6} r={5.6} fill="none" stroke="#f87171" strokeWidth={0.9} opacity={0.75} />
            </>
          ),
          { sclera: '#0b0b0f' },
        )}
        {nose}
        <path d="M43 63 L57 63" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        <path d="M45 63 L45.8 65.5 M50 63 L50 65.8 M55 63 L54.2 65.5" stroke={INK} strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />
      </>
    ),
  },
  {
    id: 'face-shocked',
    label: 'Schockiert',
    level: 15,
    category: 'face',
    over: () => brows(-3.5, 4.5, 2.6),
    render: () => (
      <>
        <g stroke="#38bdf8" strokeWidth={1.4} strokeLinecap="round">
          <path d="M31 24 L30 34 M35 22 L34.5 33 M39 25 L38.8 35" />
        </g>
        {bothEyes(-1.6, (cx) => (
          <>
            <circle cx={cx} cy={EYE.y + 0.5} r={2.6} fill={INK} />
            <circle cx={cx - 0.9} cy={EYE.y - 0.4} r={0.9} fill="#ffffff" />
          </>
        ))}
        <path
          d="M73.5 34 Q 79.5 40 79.5 44 A 4 4 0 0 1 71.5 44 Q 71.5 40 73.5 34 Z"
          fill="#38bdf8"
          stroke={INK}
          strokeWidth={1.3}
        />
        {nose}
        <ellipse cx={50} cy={64} rx={3.6} ry={5.2} fill={INK} />
        <ellipse cx={50} cy={63} rx={2} ry={3} fill="#f43f5e" />
      </>
    ),
  },
  {
    id: 'face-hazel',
    label: 'Warmer Blick',
    level: 1,
    category: 'face',
    over: () => brows(-1, 0.5, 2.8),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#78350f', irisSecondary: '#d9a066', lashes: true })}
        {animeEye(EYE.right, { iris: '#78350f', irisSecondary: '#d9a066', lashes: true })}
        {nose}
        {blush()}
        <path d="M44.5 62.5 Q 50 66.5 55.5 62.5" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'face-emerald',
    label: 'Grüne Augen',
    level: 1,
    category: 'face',
    over: () => brows(0.8, 0.5, 2.8),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#15803d', irisSecondary: '#86efac' })}
        {animeEye(EYE.right, { iris: '#15803d', irisSecondary: '#86efac' })}
        {nose}
        <path d="M45 62.5 Q 50 65.5 55 62.5" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <path d="M43 60.5 L44 62" stroke={INK} strokeWidth={1.3} strokeLinecap="round" opacity={0.5} />
        <path d="M57 60.5 L56 62" stroke={INK} strokeWidth={1.3} strokeLinecap="round" opacity={0.5} />
      </>
    ),
  },
  {
    id: 'face-sleepy',
    label: 'Verschlafen',
    level: 3,
    category: 'face',
    over: () => brows(-0.8, 2.6, 2.4),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#6d28d9', irisSecondary: '#c4b5fd', narrow: 4.6 })}
        {animeEye(EYE.right, { iris: '#6d28d9', irisSecondary: '#c4b5fd', narrow: 4.6 })}
        {/* Schatten unter den Augen — ohne die wirkt es nur zugekniffen. */}
        <g stroke={INK} strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.26}>
          <path d={`M${EYE.left - 4.5} ${EYE.y + 10.5} Q ${EYE.left} ${EYE.y + 12.5} ${EYE.left + 4.5} ${EYE.y + 10.5}`} />
          <path d={`M${EYE.right - 4.5} ${EYE.y + 10.5} Q ${EYE.right} ${EYE.y + 12.5} ${EYE.right + 4.5} ${EYE.y + 10.5}`} />
        </g>
        {nose}
        <ellipse cx={50} cy={64} rx={3.4} ry={4.6} fill={INK} />
        <ellipse cx={50} cy={63} rx={1.9} ry={2.6} fill="#f43f5e" />
        {/* Schlafblasen neben der Wange — oben verdeckt sie jede Frisur. */}
        <path d="M81 50 L84 55 L81 60 L78 55 Z" fill="#93c5fd" opacity={0.9} />
        <path d="M87 61 L89 64.5 L87 68 L85 64.5 Z" fill="#93c5fd" opacity={0.7} />
      </>
    ),
  },
  {
    id: 'face-cat',
    label: 'Katzenlächeln',
    level: 5,
    category: 'face',
    over: () => brows(-2, 2.2, 2.6),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#ca8a04', irisSecondary: '#fde047', narrow: 1.4 })}
        {animeEye(EYE.right, { iris: '#ca8a04', irisSecondary: '#fde047', narrow: 1.4 })}
        {nose}
        {blush()}
        {/* Das klassische Katzenmaul: zwei Bogen, die sich in der Mitte treffen. */}
        <path
          d="M43 61.5 Q 46.5 66.5 50 62 Q 53.5 66.5 57 61.5"
          stroke={INK}
          strokeWidth={2.6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g stroke={INK} strokeWidth={1.2} strokeLinecap="round" opacity={0.55}>
          <path d="M26 58 L34 59.5 M26 62 L34 61.5" />
          <path d="M74 58 L66 59.5 M74 62 L66 61.5" />
        </g>
      </>
    ),
  },
  {
    id: 'face-scar',
    label: 'Narbe',
    level: 12,
    category: 'face',
    over: () => brows(4.2, -0.5, 3.4),
    render: () => (
      <>
        {animeEye(EYE.left, { iris: '#334155', irisSecondary: '#94a3b8', narrow: 2.2 })}
        {animeEye(EYE.right, { iris: '#334155', irisSecondary: '#94a3b8', narrow: 2.2 })}
        {nose}
        {/* Laeuft an der Braue vorbei, nicht ueber das Auge — sonst wirkt es wie ein Riss. */}
        <path
          d={`M${EYE.right + 11} ${EYE.y - 14} L${EYE.right + 6} ${EYE.y + 9}`}
          stroke="#b45309"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <g stroke="#b45309" strokeWidth={1.4} strokeLinecap="round">
          <path d={`M${EYE.right + 7.5} ${EYE.y - 8} l 4 -1.5`} />
          <path d={`M${EYE.right + 6.6} ${EYE.y - 2} l 4 -1.5`} />
        </g>
        <path d="M43 63 L57 62" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      </>
    ),
  },
];

/** Manga-Glanzband ueber dem Scheitel. */
function hairShine(color: string, d = 'M31 24 Q 50 15.5 69 24 Q 50 19.5 31 24 Z') {
  return <path d={d} fill={color} opacity={0.85} />;
}

/**
 * Schatten, den der Pony auf die Stirn wirft. Liegt als erstes im Haar-Layer,
 * die Kappe deckt den oberen Teil wieder ab — sichtbar bleibt der Saum.
 */
const fringeShade = <path d="M24 22 Q 50 29 76 22 L76 33 Q 50 43 24 33 Z" fill={INK} opacity={0.15} />;

/** Oberer Bogen jeder Haarkappe, von der linken zur rechten Schlaefe. */
const CAP_TOP = 'M20 47 C19 22 31 7.5 50 7.5 C69 7.5 81 22 80 47';

/**
 * Ponysaum von rechts nach links: `tips` sind die Straehnenspitzen, `notch`
 * die Hoehe der Kerben dazwischen. Die kubischen Bogen machen daraus weiche
 * Sicheln — der frueher benutzte Zickzack sah aus wie ein Saegeblatt.
 */
function fringe(tips: readonly (readonly [number, number])[], notch = 21): string {
  let d = '';
  tips.forEach(([x, y], i) => {
    const prev = tips[i - 1];
    if (!prev) {
      d += ` C ${x + 9} ${y - 14} ${x + 4.5} ${y - 8} ${x} ${y}`;
      return;
    }
    const nx = (prev[0] + x) / 2;
    d += ` C ${prev[0] - 1.5} ${notch + 3} ${nx + 3} ${notch} ${nx} ${notch}`;
    d += ` C ${nx - 3} ${notch} ${x + 3} ${y - 7} ${x} ${y}`;
  });
  return d;
}

/** Fertige Haarkappe: Bogen, Ponysaum und der Rueckweg zur linken Schlaefe. */
function cap(tips: readonly (readonly [number, number])[], notch = 21): string {
  return `${CAP_TOP}${fringe(tips, notch)} C ${tips[tips.length - 1][0] - 5} ${tips[tips.length - 1][1] - 8} ${23} ${36} ${20} ${47} Z`;
}

/**
 * Lange Straehne neben dem Gesicht — Bleach zeichnet sie an fast jeder Figur.
 * Sie faellt vom Schlaefenpunkt nach unten und zieht dabei leicht zur Mitte.
 */
function sideLock(x0: number, y0: number, len: number, fill: string, drift = 3) {
  const out = x0 < 50 ? -1 : 1;
  const x1 = x0 - drift * out;
  return (
    <path
      key={`${x0}-${y0}`}
      d={
        `M${x0 - 4.6 * out} ${y0} C${x0 - 5.4 * out} ${y0 + len * 0.5} ${x1 - 3 * out} ${y0 + len * 0.85} ${x1} ${y0 + len} ` +
        `C${x1 + 2.4 * out} ${y0 + len * 0.8} ${x0 + 1.6 * out} ${y0 + len * 0.45} ${x0 + 1.2 * out} ${y0} Z`
      }
      fill={fill}
      stroke={INK}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  );
}

/** Rueckenlange Maehne hinter Kopf und Schultern. */
function longBack(fill: string, d = 'M17 96 C12 58 16 24 50 24 C84 24 88 58 83 96 C77 70 74 50 67 44 C59 38 41 38 33 44 C26 50 23 70 17 96 Z') {
  return <path d={d} fill={fill} stroke={INK} strokeWidth={1.9} strokeLinejoin="round" />;
}

/** Straehnenkanten auf der Kappe — feine Linien in einem helleren Ton. */
function strands(color: string, d: string, width = 1.3) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" opacity={0.85} />;
}

export const HAIRS: readonly AvatarPart[] = [
  { id: 'hair-none', label: 'Ohne', level: 1, category: 'hair' },
  {
    id: 'hair-ichigo',
    label: 'Ichigo-Spikes',
    level: 1,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" fill="#c2410c">
        <path d="M23 48 L11 35 L20 30 L9 17 L23 19 L18 3 L33 12 L37 -1 L47 10 L50 -3 L54 10 L64 -1 L68 12 L83 3 L78 19 L92 17 L81 30 L90 35 L78 48 Z" />
        <path d="M24 43 L15 61 L28 51 Z" />
        <path d="M76 43 L85 61 L72 51 Z" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [70, 31.5],
            [61, 34.5],
            [51, 30.5],
            [41, 33.5],
            [31, 29.5],
          ], 24.5)}
          fill="#f97316"
          stroke={INK}
          strokeWidth={2}
        />
        {hairShine('#fdba74')}
        {strands('#ffedd5', 'M66 32 C67 26 66 21 63 17 M55 34 C56 27 54 21 51 17 M44 33 C45 26 43 21 40 18 M35 30 C35 25 33 21 31 18')}
      </g>
    ),
  },
  {
    id: 'hair-ash',
    label: 'Zerzauster Schnitt',
    level: 1,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" fill="#18181b">
        <path d="M22 47 L13 39 L19 31 L11 22 L23 20 L20 8 L33 14 L40 4 L50 12 L60 4 L67 14 L80 8 L77 20 L89 22 L81 31 L87 39 L78 47 Z" />
        <path d="M25 42 L20 56 L30 49 Z" />
        <path d="M75 42 L80 56 L70 49 Z" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [71, 30.5],
            [63, 33.5],
            [55, 29.5],
            [45, 33.5],
            [36, 28.5],
            [29, 31.5],
          ], 25.5)}
          fill="#27272a"
          stroke={INK}
          strokeWidth={2}
        />
        <path d="M56 20 C60 11 66 6 73 5 C67 10 62 15 60 22 Z" fill="#27272a" stroke={INK} strokeWidth={1.7} />
        {hairShine('#52525b')}
        {strands('#71717a', 'M67 31 C68 25 66 20 63 16 M50 32 C51 26 49 21 46 18 M34 31 C34 25 32 21 30 18')}
      </g>
    ),
  },
  {
    id: 'hair-shonen-wild',
    label: 'Wilder Shonen-Sturm',
    level: 1,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" fill="#1e1b4b">
        <path d="M22 47 L8 37 L18 29 L5 16 L21 15 L13 -2 L32 9 L38 -8 L50 5 L62 -8 L68 9 L87 -2 L79 15 L95 16 L82 29 L92 37 L78 47 Z" />
        <path d="M20 44 L10 60 L24 52 Z" />
        <path d="M80 44 L90 60 L76 52 Z" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [69, 32.5],
            [59, 35.5],
            [50, 29.5],
            [40, 34.5],
            [30, 30.5],
          ], 22.5)}
          fill="#312e81"
          stroke={INK}
          strokeWidth={2}
        />
        {hairShine('#6366f1')}
        {strands('#a5b4fc', 'M64 33 C66 25 64 19 60 14 M54 35 C55 26 53 20 49 15 M45 34 C46 26 43 20 39 15 M34 31 C34 24 32 19 29 15')}
      </g>
    ),
  },
  {
    id: 'hair-saiyan',
    label: 'Super-Spikes',
    level: 2,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={2} strokeLinejoin="round" fill="#ca8a04">
        <path d="M22 45 L7 29 L17 22 L3 5 L21 7 L16 -14 L35 -2 L44 -20 L52 -2 L64 -18 L66 -2 L82 -13 L78 7 L96 5 L82 22 L92 29 L78 45 Z" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [70, 30.5],
            [60, 34.5],
            [50, 27.5],
            [40, 34.5],
            [30, 30.5],
          ], 19.5)}
          fill="#facc15"
          stroke={INK}
          strokeWidth={2}
        />
        {hairShine('#fef08a')}
        {strands('#ffffff', 'M64 32 C66 22 64 15 60 9 M54 34 C55 23 53 15 50 9 M45 33 C46 23 43 15 39 10', 1.5)}
      </g>
    ),
  },
  {
    id: 'hair-bleach-captain',
    label: 'Taicho-Strähnen',
    level: 2,
    category: 'hair',
    behind: () => (
      <g strokeLinejoin="round">
        {longBack('#111827')}
        <path d="M17 96 C13 66 15 40 22 30 C20 52 19 74 21 96 Z" fill="#020617" opacity={0.5} />
        <path d="M83 96 C87 66 85 40 78 30 C80 52 81 74 79 96 Z" fill="#020617" opacity={0.5} />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [72, 31.5],
            [64, 34.5],
            [56, 30.5],
            [50, 35.5],
            [44, 30.5],
            [36, 34.5],
            [28, 31.5],
          ], 27.5)}
          fill="#1e293b"
          stroke={INK}
          strokeWidth={2}
        />
        {sideLock(27, 28, 38, '#111827', 1)}
        {sideLock(73, 28, 38, '#111827', 1)}
        <path d="M31 21 C33 15 38 11 44 9 C38 13 34 17 33 23 Z" fill="#e2e8f0" stroke={INK} strokeWidth={1.4} />
        {hairShine('#64748b')}
        {strands('#64748b', 'M68 33 C69 27 67 22 64 18 M52 34 C53 27 51 22 48 18 M40 34 C41 27 39 22 36 18')}
      </g>
    ),
  },
  {
    id: 'hair-pokemon-rival',
    label: 'Feuerroter Zopf',
    level: 3,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.9} strokeLinejoin="round">
        <path
          d="M64 14 C80 2 95 12 95 32 C95 52 87 72 76 84 L64 76 C76 64 83 48 83 34 C83 23 74 18 65 23 Z"
          fill="#b91c1c"
        />
        <path d="M76 84 L80 98 L62 90 Z" fill="#991b1b" />
        <g stroke="#7f1d1d" strokeWidth={1.6} fill="none">
          <path d="M74 16 C86 20 89 32 87 46 M72 26 C82 32 84 46 80 60" />
        </g>
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        <path
          d="M20 46 C19 21 31 7 50 7 C69 7 81 21 80 46 C78 34 74 27 68 25 C62 21 38 21 32 25 C26 27 22 34 20 46 Z"
          fill="#dc2626"
          stroke={INK}
          strokeWidth={2}
        />
        {strands('#7f1d1d', 'M25 40 C30 26 39 18 50 16 C61 18 70 26 75 40 M28 43 C33 31 40 24 50 22 C60 24 67 31 72 43', 1.6)}
        <path d="M22 32 Q 50 20 78 32 L78 39 Q 50 27 22 39 Z" fill="#1c1917" stroke={INK} strokeWidth={1.8} />
        <path d="M22 32 Q 50 20 78 32 L78 34.5 Q 50 22.5 22 34.5 Z" fill="#44403c" />
        {hairShine('#f87171', 'M33 19 Q 50 11.5 67 19 Q 50 15.5 33 19 Z')}
      </g>
    ),
  },
  {
    id: 'hair-ninja-side',
    label: 'Shinobi-Schnitt',
    level: 3,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" fill="#1e3a8a">
        <path d="M23 46 L14 36 L20 26 L12 18 L24 18 L22 6 L36 12 L44 2 L54 10 L64 2 L72 12 L84 8 L80 20 L90 24 L82 34 L77 46 Z" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [73, 30.5],
            [66, 33.5],
            [58, 28.5],
            [47, 35.5],
            [36, 30.5],
            [29, 33.5],
          ], 25.5)}
          fill="#1d4ed8"
          stroke={INK}
          strokeWidth={2}
        />
        <path
          d="M27 24 C35 13 48 8 62 11 C50 14 40 20 34 29 C31 34 29.5 39 29 44 C26 37 25 29 27 24 Z"
          fill="#1e40af"
          stroke={INK}
          strokeWidth={1.7}
        />
        {sideLock(26, 30, 24, '#1e3a8a', 1)}
        {hairShine('#60a5fa')}
        {strands('#93c5fd', 'M68 32 C69 25 66 20 62 16 M52 34 C54 26 51 21 47 17')}
      </g>
    ),
  },
  {
    id: 'hair-hime-cut',
    label: 'Prinzessinnen-Schnitt',
    level: 4,
    category: 'hair',
    behind: () => (
      <g strokeLinejoin="round">
        {longBack('#4c1d95')}
        <path d="M50 24 C66 24 74 34 78 50 C74 40 66 33 50 33 C34 33 26 40 22 50 C26 34 34 24 50 24 Z" fill="#5b21b6" opacity={0.6} />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [73, 30.5],
            [66, 33],
            [58, 31],
            [50, 33.5],
            [42, 31],
            [34, 33],
            [27, 30.5],
          ], 31.5)}
          fill="#6d28d9"
          stroke={INK}
          strokeWidth={2}
        />
        {sideLock(27, 26, 42, '#5b21b6', 1)}
        {sideLock(73, 26, 42, '#5b21b6', 1)}
        {hairShine('#a78bfa')}
        {strands('#c4b5fd', 'M62 33 C63 28 61 24 58 21 M46 34 C47 29 45 25 42 22')}
      </g>
    ),
  },
  {
    id: 'hair-cyber-twintails',
    label: 'Anime-Twin-Tails',
    level: 4,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" fill="#0e7490">
        <path d="M26 26 C10 32 4 52 10 74 C14 86 20 92 24 94 C18 80 16 62 20 48 C22 40 26 33 30 30 Z" />
        <path d="M74 26 C90 32 96 52 90 74 C86 86 80 92 76 94 C82 80 84 62 80 48 C78 40 74 33 70 30 Z" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [71, 31.5],
            [62, 34.5],
            [52, 29.5],
            [42, 34.5],
            [31, 31.5],
          ], 25.5)}
          fill="#06b6d4"
          stroke={INK}
          strokeWidth={2}
        />
        <g fill="#f472b6" stroke={INK} strokeWidth={1.6}>
          <circle cx={23} cy={32} r={5.5} />
          <circle cx={77} cy={32} r={5.5} />
        </g>
        {hairShine('#67e8f9')}
      </g>
    ),
  },
  {
    id: 'hair-short',
    label: 'Kurz',
    level: 1,
    category: 'hair',
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [72, 28.5],
            [64, 31.5],
            [56, 27.5],
            [46, 31.5],
            [37, 27.5],
            [29, 30.5],
          ], 27.5)}
          fill="#78350f"
          stroke={INK}
          strokeWidth={2}
        />
        {hairShine('#b45309')}
        {strands('#a16207', 'M68 30 C69 25 67 21 64 18 M51 31 C52 26 50 22 47 19 M34 30 C34 25 32 22 30 19')}
      </g>
    ),
  },
  {
    id: 'hair-long',
    label: 'Lang',
    level: 1,
    category: 'hair',
    behind: () => longBack('#78350f'),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [72, 30.5],
            [63, 33.5],
            [54, 29.5],
            [44, 33.5],
            [34, 29.5],
            [27, 32.5],
          ], 27.5)}
          fill="#92400e"
          stroke={INK}
          strokeWidth={2}
        />
        {sideLock(26, 28, 36, '#78350f')}
        {sideLock(74, 28, 36, '#78350f')}
        {hairShine('#d97706')}
        {strands('#f59e0b', 'M67 32 C68 26 66 22 63 18 M49 33 C50 27 48 23 45 19')}
      </g>
    ),
  },
  {
    id: 'hair-ponytail',
    label: 'Pferdeschwanz',
    level: 1,
    category: 'hair',
    behind: () => (
      <path
        d="M72 26 C88 32 94 54 88 78 C85 89 80 95 74 98 C81 82 82 60 76 47 C73 40 68 35 63 32 Z"
        fill="#7c2d12"
        stroke={INK}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [72, 29.5],
            [63, 32.5],
            [54, 28.5],
            [44, 32.5],
            [34, 28.5],
            [28, 31.5],
          ], 26.5)}
          fill="#9a3412"
          stroke={INK}
          strokeWidth={2}
        />
        <rect x={70} y={24} width={9} height={7.5} rx={2.5} fill="#fbbf24" stroke={INK} strokeWidth={1.5} />
        {hairShine('#c2410c')}
      </g>
    ),
  },
  {
    id: 'hair-braids',
    label: 'Zöpfe',
    level: 1,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" fill="#6b4212">
        <path d="M24 34 C15 43 13 62 17 84 L29 82 C25 64 26 48 32 39 Z" />
        <path d="M76 34 C85 43 87 62 83 84 L71 82 C75 64 74 48 68 39 Z" />
        <g stroke="#1c1917" strokeWidth={1.3} fill="none" opacity={0.7}>
          <path d="M17 48 L29 52 M16 60 L28 63 M16 72 L28 74" />
          <path d="M83 48 L71 52 M84 60 L72 63 M84 72 L72 74" />
        </g>
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [71, 29.5],
            [62, 32.5],
            [53, 28.5],
            [43, 32.5],
            [34, 28.5],
            [28, 31.5],
          ], 26.5)}
          fill="#7c5518"
          stroke={INK}
          strokeWidth={2}
        />
        <g fill="#f472b6" stroke={INK} strokeWidth={1.4}>
          <circle cx={22} cy={85} r={3.6} />
          <circle cx={78} cy={85} r={3.6} />
        </g>
        {hairShine('#92651f')}
      </g>
    ),
  },
  {
    id: 'hair-bob',
    label: 'Anime-Bob',
    level: 1,
    category: 'hair',
    behind: () => (
      <path
        d="M18 68 C14 40 20 19 50 19 C80 19 86 40 82 68 C78 51 74 40 67 36 C59 31 41 31 33 36 C26 40 22 51 18 68 Z"
        fill="#3b4a63"
        stroke={INK}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [73, 29.5],
            [65, 32.5],
            [57, 28.5],
            [47, 32.5],
            [38, 28.5],
            [29, 31.5],
          ], 27.5)}
          fill="#54657f"
          stroke={INK}
          strokeWidth={2}
        />
        <path d="M48 21 C45.5 30 45.5 39 47.5 47 L51.5 46 C50 38 50.5 29 52.5 21.5 Z" fill="#1e293b" stroke={INK} strokeWidth={1.5} />
        {sideLock(27, 30, 28, '#334155', 1)}
        {sideLock(73, 30, 28, '#334155', 1)}
        {hairShine('#94a3b8')}
      </g>
    ),
  },
  {
    id: 'hair-curls',
    label: 'Locken',
    level: 1,
    category: 'hair',
    behind: () => (
      <g fill="#3f2a12" stroke={INK} strokeWidth={1.7}>
        {[
          [21, 30, 7.5],
          [17, 42, 8],
          [20, 55, 7],
          [79, 30, 7.5],
          [83, 42, 8],
          [80, 55, 7],
          [33, 14, 8.5],
          [50, 9, 9],
          [67, 14, 8.5],
        ].map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d="M20 46 C19 21 31 7 50 7 C69 7 81 21 80 46 C77 35 72 30 66 31 C60 27 40 27 34 31 C28 30 23 35 20 46 Z"
          fill="#57330f"
          stroke={INK}
          strokeWidth={2}
        />
        <g fill="#6b4212" stroke={INK} strokeWidth={1.4}>
          {[
            [30, 31, 6],
            [42, 28, 6.5],
            [55, 28, 6.5],
            [67, 31, 6],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        {hairShine('#a16207', 'M33 18 Q 50 11 67 18 Q 50 15 33 18 Z')}
      </g>
    ),
  },
  {
    id: 'hair-bun',
    label: 'Dutt',
    level: 2,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.9} fill="#1c1917">
        <circle cx={50} cy={5} r={12.5} />
        <path d="M50 -5 C56 -1 58 6 56 13 C54 6 50 2 45 0 Z" fill="#3f3f46" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [72, 28.5],
            [63, 31.5],
            [54, 27.5],
            [45, 31.5],
            [35, 27.5],
            [28, 30.5],
          ], 28.5)}
          fill="#292524"
          stroke={INK}
          strokeWidth={2}
        />
        {strands('#57534e', 'M30 30 C34 19 41 12 50 10 C59 12 66 19 70 30 M35 28 C39 20 44 15 50 14 C56 15 61 20 65 28', 1.5)}
        {hairShine('#57534e')}
      </g>
    ),
  },
  {
    id: 'hair-space-buns',
    label: 'Space Buns',
    level: 3,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.9} fill="#a21caf">
        <circle cx={22} cy={16} r={11.5} />
        <circle cx={78} cy={16} r={11.5} />
        <path d="M22 5 C28 8 30 14 29 21 C27 14 24 11 19 10 Z" fill="#d946ef" />
        <path d="M78 5 C72 8 70 14 71 21 C73 14 76 11 81 10 Z" fill="#d946ef" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [71, 29.5],
            [62, 32.5],
            [53, 28.5],
            [43, 32.5],
            [34, 28.5],
            [28, 31.5],
          ], 27.5)}
          fill="#c026d3"
          stroke={INK}
          strokeWidth={2}
        />
        {hairShine('#f0abfc')}
      </g>
    ),
  },
  {
    id: 'hair-wavy',
    label: 'Wellen',
    level: 5,
    category: 'hair',
    behind: () => (
      <g strokeLinejoin="round">
        <path
          d="M16 94 C10 62 14 26 50 26 C86 26 90 62 84 94 C80 84 82 74 76 68 C82 60 78 48 70 44 C60 38 40 38 30 44 C22 48 18 60 24 68 C18 74 20 84 16 94 Z"
          fill="#b45309"
          stroke={INK}
          strokeWidth={1.9}
        />
        <g stroke="#78350f" strokeWidth={1.5} fill="none" opacity={0.75}>
          <path d="M22 54 C28 60 26 70 20 78" />
          <path d="M78 54 C72 60 74 70 80 78" />
        </g>
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [72, 32],
            [63, 28],
            [54, 33],
            [44, 28],
            [33, 32],
          ], 25)}
          fill="#d97706"
          stroke={INK}
          strokeWidth={2}
        />
        {sideLock(26, 28, 34, '#b45309', 0)}
        {sideLock(74, 28, 34, '#b45309', 0)}
        {hairShine('#fcd34d')}
      </g>
    ),
  },
  {
    id: 'hair-mohawk',
    label: 'Irokese',
    level: 7,
    category: 'hair',
    behind: () => (
      <path
        d="M32 26 L36 2 L41 20 L45 0 L50 18 L55 0 L59 20 L64 2 L68 26 C63 32 57 35 50 36 C43 35 37 32 32 26 Z"
        fill="#7f1d1d"
        stroke={INK}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
    ),
    render: () => (
      <g strokeLinejoin="round">
        <path
          d="M21 44 C20 24 32 11 50 11 C68 11 80 24 79 44 C76 34 72 29 67 28 Q 50 22 33 28 C28 29 24 34 21 44 Z"
          fill="#1c1917"
          stroke={INK}
          strokeWidth={2}
        />
        <path
          d="M34 24 L38 5 L42 19 L46 3 L50 17 L54 3 L58 19 L62 5 L66 24 C61 30 56 32 50 33 C44 32 39 30 34 24 Z"
          fill="#dc2626"
          stroke={INK}
          strokeWidth={2}
        />
        <path d="M38 22 L41 9 L44 18 L47 7 L50 16 L53 7 L56 18 L59 9 L62 22 C58 27 54 29 50 29.5 C46 29 42 27 38 22 Z" fill="#f87171" opacity={0.85} />
      </g>
    ),
  },
  {
    id: 'hair-rainbow',
    label: 'Regenbogen',
    level: 9,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round">
        <path d="M22 46 L10 32 L20 26 L8 12 L24 14 L20 -2 L36 8 L42 -8 L50 4 L58 -8 L64 8 L80 -2 L76 14 L92 12 L80 26 L90 32 L78 46 Z" fill="#7e22ce" />
      </g>
    ),
    render: () => {
      const d = cap([
        [70, 31.5],
        [60, 34.5],
        [50, 29.5],
        [40, 34.5],
        [30, 31.5],
      ], 22.5);
      return (
        <g strokeLinejoin="round">
          {fringeShade}
          <defs>
            <linearGradient id="hair-rainbow-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e11d48" />
              <stop offset="25%" stopColor="#f97316" />
              <stop offset="45%" stopColor="#facc15" />
              <stop offset="65%" stopColor="#22c55e" />
              <stop offset="85%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <path d={d} fill="url(#hair-rainbow-grad)" stroke={INK} strokeWidth={2} />
          {hairShine('#ffffff', 'M32 21 Q 50 13 68 21 Q 50 17 32 21 Z')}
          {strands('#ffffff', 'M64 32 C66 24 64 18 60 13 M54 34 C55 25 53 19 50 14 M45 33 C46 25 43 19 39 14', 1.2)}
        </g>
      );
    },
  },
  {
    id: 'hair-flame',
    label: 'Flammenmähne',
    level: 12,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round">
        <path
          d="M22 48 C14 36 16 22 24 12 C22 22 25 28 28 30 C26 16 32 4 42 -2 C38 8 40 16 44 20 C42 6 48 -6 58 -10 C54 2 56 12 60 18 C60 8 66 0 74 -2 C70 8 72 18 76 24 C80 20 82 14 82 8 C88 20 86 38 78 48 Z"
          fill="#b91c1c"
        />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [70, 30.5],
            [60, 34.5],
            [50, 27.5],
            [40, 34.5],
            [30, 30.5],
          ], 20.5)}
          fill="#ea580c"
          stroke={INK}
          strokeWidth={2}
        />
        <path
          d="M30 33 C34 22 38 15 40 37 C43 24 46 16 50 30 C54 16 57 24 60 37 C62 15 66 22 70 33 C64 27 58 26 54 30 C50 24 46 26 42 31 C38 26 34 28 30 33 Z"
          fill="#facc15"
          opacity={0.85}
        />
        {hairShine('#fef08a')}
      </g>
    ),
  },
  {
    id: 'hair-frost',
    label: 'Eiskristall',
    level: 16,
    category: 'hair',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round" fill="#bae6fd">
        <path d="M22 46 L9 34 L19 28 L7 14 L23 16 L18 0 L34 10 L38 -6 L50 6 L62 -6 L66 10 L82 0 L77 16 L93 14 L81 28 L91 34 L78 46 Z" />
      </g>
    ),
    render: () => (
      <g strokeLinejoin="round">
        {fringeShade}
        <path
          d={cap([
            [70, 30.5],
            [60, 33.5],
            [50, 28.5],
            [40, 33.5],
            [30, 30.5],
          ], 21.5)}
          fill="#e0f2fe"
          stroke={INK}
          strokeWidth={2}
        />
        {strands('#38bdf8', 'M64 32 C66 23 64 17 60 12 M54 33 C55 24 53 18 50 13 M45 32 C46 24 43 18 39 13', 1.5)}
        <g fill="#7dd3fc">
          {[
            [28, 27, 1.7],
            [43, 12, 1.5],
            [58, 10, 1.6],
            [72, 26, 1.7],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      </g>
    ),
  },
  {
    id: 'hair-galaxy',
    label: 'Galaxiehaar',
    level: 20,
    category: 'hair',
    behind: () => longBack('#312e81'),
    render: () => {
      const d = cap([
        [71, 30.5],
        [62, 33.5],
        [52, 28.5],
        [42, 33.5],
        [31, 30.5],
      ], 24.5);
      return (
        <g strokeLinejoin="round">
          {fringeShade}
          <defs>
            <linearGradient id="hair-galaxy-grad" x1="0" y1="0" x2="0.7" y2="1">
              <stop offset="0%" stopColor="#4338ca" />
              <stop offset="55%" stopColor="#7e22ce" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>
          <path d={d} fill="url(#hair-galaxy-grad)" stroke={INK} strokeWidth={2} />
          <g fill="#fef3c7">
            {[
              [34, 24, 1.5],
              [58, 20, 1.7],
              [69, 30, 1.3],
              [27, 33, 1.4],
              [46, 13, 1.2],
              [51, 27, 1.5],
              [64, 38, 1.2],
            ].map(([cx, cy, r]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
            ))}
          </g>
          {hairShine('#c4b5fd', 'M31 21 Q 50 13 69 21 Q 50 17 31 21 Z')}
        </g>
      );
    },
  },
];

/** Schulterpartie: Grundform jeder Kleidung, Halsausschnitt inklusive. */
const TORSO_D = 'M10 100 C11 86 22 78 34.5 75 Q 50 86 65.5 75 C78 78 89 86 90 100 Z';

function torso(fill: string, shade: string) {
  return (
    <>
      <path d={TORSO_D} fill={fill} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M65.5 75 C78 78 89 86 90 100 L76 100 C75 89 71 81 63.5 77.5 Z" fill={shade} opacity={0.5} />
      <path d="M34.5 75 C25 77.5 18 84 15.5 92 L20 94 C22.5 86.5 27.5 80.5 36.5 77.5 Z" fill="#ffffff" opacity={0.14} />
    </>
  );
}

/** Rundhalsbuendchen. */
function crewNeck(color: string) {
  return (
    <path
      d="M34.5 75 Q 50 86 65.5 75"
      fill="none"
      stroke={color}
      strokeWidth={2.8}
      strokeLinecap="round"
    />
  );
}

/**
 * Kimono-Kragen: weisser Untermantel, darueber die beiden Vorderteile —
 * rechts ueber links, wie es Shihakusho und Gi tragen.
 */
function kimonoCollar(band: string, under: string) {
  return (
    <g strokeLinejoin="round" stroke={INK}>
      <path d="M32.5 73 L50 97 L67.5 73 L61 70.5 L50 86 L39 70.5 Z" fill={under} strokeWidth={1.4} />
      <path d="M63 77 L69 80.5 L57 100 L47.5 100 Z" fill={band} strokeWidth={1.4} />
      <path d="M37 77 L31 80.5 L41 96 L47 92 Z" fill={band} strokeWidth={1.4} />
    </g>
  );
}

/** Obi — breite Schaerpe ueber der Brust. */
function obi(fill: string, y = 92) {
  return <rect x={9} y={y} width={82} height={8} fill={fill} stroke={INK} strokeWidth={1.5} />;
}

export const OUTFITS: readonly AvatarPart[] = [
  {
    id: 'outfit-tee',
    label: 'Trainingsshirt',
    level: 1,
    category: 'outfit',
    render: () => (
      <>
        {torso('#475569', '#1e293b')}
        {crewNeck('#94a3b8')}
        <path d="M26 79 C22 85 19.5 92 19 100" stroke={INK} strokeWidth={1.6} fill="none" opacity={0.6} />
        <path d="M74 79 C78 85 80.5 92 81 100" stroke={INK} strokeWidth={1.6} fill="none" opacity={0.6} />
        <path d="M44 90 L56 90 L56 100 L44 100 Z" fill="#94a3b8" opacity={0.35} />
      </>
    ),
  },
  {
    id: 'outfit-tank',
    label: 'Tanktop',
    level: 1,
    category: 'outfit',
    render: () => (
      <>
        {torso('#0369a1', '#075985')}
        <path
          d="M36 76 Q 50 100 64 76 L58.5 74 Q 50 92 41.5 74 Z"
          fill="#e0f2fe"
          stroke={INK}
          strokeWidth={1.7}
          strokeLinejoin="round"
          opacity={0.25}
        />
        <path d="M36 76 Q 50 100 64 76" fill="none" stroke={INK} strokeWidth={1.8} />
        <path d="M22 82 C19 88 17.5 94 17 100" stroke="#38bdf8" strokeWidth={2.2} fill="none" />
        <path d="M78 82 C81 88 82.5 94 83 100" stroke="#38bdf8" strokeWidth={2.2} fill="none" />
      </>
    ),
  },
  {
    id: 'outfit-trainer',
    label: 'Sportjacke',
    level: 1,
    category: 'outfit',
    render: () => (
      <>
        {torso('#1d4ed8', '#1e3a8a')}
        <path d="M33 76 Q 50 88 67 76 L67 82 Q 50 94 33 82 Z" fill="#0f172a" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M50 88 L50 100" stroke="#e2e8f0" strokeWidth={2.2} />
        <g stroke="#f8fafc" strokeWidth={1.8} fill="none" opacity={0.9}>
          <path d="M26 80 C22.5 86 20.5 93 20 100" />
          <path d="M30 82.5 C26.5 88 24.5 94 24 100" />
          <path d="M74 80 C77.5 86 79.5 93 80 100" />
          <path d="M70 82.5 C73.5 88 75.5 94 76 100" />
        </g>
        <circle cx={50} cy={90} r={2.4} fill="#fbbf24" stroke={INK} strokeWidth={1.2} />
      </>
    ),
  },
  {
    id: 'outfit-shinigami',
    label: 'Shinigami-Robe',
    level: 2,
    category: 'outfit',
    render: () => (
      <>
        {torso('#18181b', '#09090b')}
        {kimonoCollar('#18181b', '#f8fafc')}
        {obi('#3f3f46')}
        <path d="M9 92 L91 92" stroke="#71717a" strokeWidth={1.2} opacity={0.8} />
        <path d="M24 80 C20 86 18 93 17.5 100" stroke="#3f3f46" strokeWidth={1.8} fill="none" />
        <path d="M76 80 C80 86 82 93 82.5 100" stroke="#3f3f46" strokeWidth={1.8} fill="none" />
      </>
    ),
  },
  {
    id: 'outfit-leotard',
    label: 'Turnanzug',
    level: 2,
    category: 'outfit',
    render: () => (
      <>
        {torso('#be185d', '#831843')}
        <path d="M34.5 75 Q 50 86 65.5 75" fill="none" stroke="#fbcfe8" strokeWidth={2.6} strokeLinecap="round" />
        <path
          d="M30 82 Q 50 92 70 82 L70 87 Q 50 97 30 87 Z"
          fill="#f9a8d4"
          stroke={INK}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <g fill="#fce7f3">
          {[
            [38, 92, 1.4],
            [50, 95, 1.6],
            [62, 92, 1.4],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      </>
    ),
  },
  {
    id: 'outfit-jersey',
    label: 'Vereinstrikot',
    level: 3,
    category: 'outfit',
    render: () => (
      <>
        {torso('#dc2626', '#7f1d1d')}
        <path d="M37 75 L50 90 L63 75 L58.5 73 L50 83 L41.5 73 Z" fill="#fef2f2" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
        <path d="M18 84 C16 90 15 95 14.5 100 L23 100 C23.5 94 25 88 27 84 Z" fill="#fef2f2" opacity={0.85} />
        <path d="M82 84 C84 90 85 95 85.5 100 L77 100 C76.5 94 75 88 73 84 Z" fill="#fef2f2" opacity={0.85} />
        <path d="M44 92 L47 100 M56 92 L53 100" stroke="#fef2f2" strokeWidth={2.4} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'outfit-hoodie',
    label: 'Kapuzenpulli',
    level: 5,
    category: 'outfit',
    behind: () => (
      <path
        d="M26 88 C20 72 28 58 50 58 C72 58 80 72 74 88 C70 76 62 70 50 70 C38 70 30 76 26 88 Z"
        fill="#3f3f46"
        stroke={INK}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
    ),
    render: () => (
      <>
        {torso('#52525b', '#27272a')}
        <path
          d="M29 77 Q 50 70 71 77 Q 62 92 50 92 Q 38 92 29 77 Z"
          fill="#3f3f46"
          stroke={INK}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <path d="M29 77 Q 50 84 71 77" fill="none" stroke={INK} strokeWidth={1.4} opacity={0.6} />
        <path d="M45 90 L44 100" stroke="#e4e4e7" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M55 90 L56 100" stroke="#e4e4e7" strokeWidth={2.4} strokeLinecap="round" />
        <circle cx={44} cy={100} r={1.6} fill="#e4e4e7" />
        <circle cx={56} cy={100} r={1.6} fill="#e4e4e7" />
      </>
    ),
  },
  {
    id: 'outfit-gi',
    label: 'Kampf-Gi',
    level: 8,
    category: 'outfit',
    render: () => (
      <>
        {torso('#f1f5f9', '#94a3b8')}
        {kimonoCollar('#f8fafc', '#cbd5e1')}
        {obi('#111827', 90)}
        <path d="M62 90 L70 100 L64 100 L58 92 Z" fill="#111827" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
        <path d="M22 82 C19 88 17.5 94 17 100" stroke="#94a3b8" strokeWidth={1.6} fill="none" />
        <path d="M78 82 C81 88 82.5 94 83 100" stroke="#94a3b8" strokeWidth={1.6} fill="none" />
      </>
    ),
  },
  {
    id: 'outfit-neon',
    label: 'Neonanzug',
    level: 11,
    category: 'outfit',
    render: () => (
      <>
        {torso('#0b1120', '#020617')}
        <path d="M34.5 75 Q 50 86 65.5 75" fill="none" stroke="#22d3ee" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M24 80 C20 86 18 93 17.5 100" stroke="#22d3ee" strokeWidth={2.2} fill="none" />
        <path d="M76 80 C80 86 82 93 82.5 100" stroke="#22d3ee" strokeWidth={2.2} fill="none" />
        <path d="M32 90 Q 50 98 68 90" fill="none" stroke="#a855f7" strokeWidth={2.4} />
        <path
          d="M50 82 L55 88 L50 94 L45 88 Z"
          fill="#22d3ee"
          stroke={INK}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <path d="M50 85 L52.4 88 L50 91 L47.6 88 Z" fill="#ecfeff" />
      </>
    ),
  },
  {
    id: 'outfit-armor',
    label: 'Anime-Rüstung',
    level: 15,
    category: 'outfit',
    render: () => (
      <>
        {torso('#475569', '#1e293b')}
        <path
          d="M38 76 L50 88 L62 76 L66 80 L50 100 L34 80 Z"
          fill="#cbd5e1"
          stroke={INK}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <g stroke={INK} strokeWidth={1.9} strokeLinejoin="round">
          <path d="M19 80 C26 78 32 82 33 90 C33.5 94 33 97 32 100 L12 100 C11 92 13.5 83 19 80 Z" fill="#94a3b8" />
          <path d="M81 80 C74 78 68 82 67 90 C66.5 94 67 97 68 100 L88 100 C89 92 86.5 83 81 80 Z" fill="#94a3b8" />
        </g>
        <g fill="#e2e8f0">
          <circle cx={21} cy={88} r={1.6} />
          <circle cx={26} cy={95} r={1.6} />
          <circle cx={79} cy={88} r={1.6} />
          <circle cx={74} cy={95} r={1.6} />
        </g>
        <path d="M50 88 L53.5 93 L50 98 L46.5 93 Z" fill="#f43f5e" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
      </>
    ),
  },
  {
    id: 'outfit-champion',
    label: 'Championtrikot',
    level: 19,
    category: 'outfit',
    render: () => (
      <>
        {torso('#1e1b4b', '#0f0d2e')}
        {crewNeck('#fbbf24')}
        <path d="M20 84 C17.5 90 16 95 15.5 100 L21 100 C21.5 95 23 90 25 85.5 Z" fill="#fbbf24" />
        <path d="M80 84 C82.5 90 84 95 84.5 100 L79 100 C78.5 95 77 90 75 85.5 Z" fill="#fbbf24" />
        <path d="M44 86 L50 100 L56 86 Z" fill="#dc2626" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
        <circle cx={50} cy={94} r={5.5} fill="#facc15" stroke={INK} strokeWidth={1.6} />
        <path d="M50 90.5 L51.3 93.2 L54.2 93.6 L52.1 95.6 L52.6 98.5 L50 97.1 L47.4 98.5 L47.9 95.6 L45.8 93.6 L48.7 93.2 Z" fill="#b45309" />
      </>
    ),
  },
  {
    id: 'outfit-haori',
    label: 'Taicho-Haori',
    level: 22,
    category: 'outfit',
    render: () => (
      <>
        {torso('#18181b', '#09090b')}
        {kimonoCollar('#18181b', '#f8fafc')}
        <path
          d="M32 76 C22 79 12 87 11 100 L28 100 C29 90 32 83 37 79 Z"
          fill="#f8fafc"
          stroke={INK}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <path
          d="M68 76 C78 79 88 87 89 100 L72 100 C71 90 68 83 63 79 Z"
          fill="#f8fafc"
          stroke={INK}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <path d="M11 100 L28 100" stroke="#0f172a" strokeWidth={2.4} />
        <path d="M72 100 L89 100" stroke="#0f172a" strokeWidth={2.4} />
        <path d="M79 88 L83 92 L79 96 L75 92 Z" fill="#0f172a" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      </>
    ),
  },
  {
    id: 'outfit-espada',
    label: 'Weißer Mantel',
    level: 24,
    category: 'outfit',
    render: () => (
      <>
        {torso('#f8fafc', '#cbd5e1')}
        <path
          d="M33 75 L50 92 L67 75 L67 68 Q 50 76 33 68 Z"
          fill="#f8fafc"
          stroke={INK}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <path d="M33 68 Q 50 76 67 68 L67 71.5 Q 50 79.5 33 71.5 Z" fill="#0f172a" />
        <path d="M50 92 L50 100" stroke={INK} strokeWidth={1.8} />
        <path d="M42 88 L44 100 M58 88 L56 100" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" />
        <path d="M20 82 C17 88 15.5 94 15 100" stroke="#0f172a" strokeWidth={2} fill="none" />
        <path d="M80 82 C83 88 84.5 94 85 100" stroke="#0f172a" strokeWidth={2} fill="none" />
      </>
    ),
  },
  {
    id: 'outfit-cosmic',
    label: 'Sternenanzug',
    level: 27,
    category: 'outfit',
    render: () => (
      <>
        {torso('#312e81', '#1e1b4b')}
        <path d="M34.5 75 Q 50 86 65.5 75" fill="none" stroke="#c4b5fd" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M14 88 Q 50 100 86 88 L86 94 Q 50 106 14 94 Z" fill="#4c1d95" stroke={INK} strokeWidth={1.5} />
        <g fill="#fde68a">
          {[
            [26, 86, 1.6],
            [38, 94, 1.3],
            [62, 84, 1.5],
            [72, 92, 1.4],
            [50, 98, 1.2],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        <path
          d="M50 78 L52.6 84.2 L59.2 84.8 L54.2 89.1 L55.7 95.6 L50 92.1 L44.3 95.6 L45.8 89.1 L40.8 84.8 L47.4 84.2 Z"
          fill="#facc15"
          stroke={INK}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      </>
    ),
  },
  {
    id: 'outfit-bomber',
    label: 'Bomberjacke',
    level: 4,
    category: 'outfit',
    render: () => (
      <>
        {torso('#1e293b', '#0f172a')}
        {/* Rippbuendchen am Kragen — das macht die Jacke als Bomber erkennbar. */}
        <path d="M33 74 Q 50 86 67 74 L67 80 Q 50 92 33 80 Z" fill="#f97316" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M35.5 76.5 Q 50 87 64.5 76.5" fill="none" stroke="#fdba74" strokeWidth={1.2} opacity={0.8} />
        <path d="M50 88 L50 100" stroke="#94a3b8" strokeWidth={2.2} />
        <g stroke="#f97316" strokeWidth={2.4} fill="none">
          <path d="M22 82 C19 88 17.5 94 17 100" />
          <path d="M78 82 C81 88 82.5 94 83 100" />
        </g>
        <rect x={60} y={88} width={9} height={6} rx={1.5} fill="#334155" stroke={INK} strokeWidth={1.2} />
      </>
    ),
  },
  {
    id: 'outfit-croptop',
    label: 'Sport-Top',
    level: 6,
    category: 'outfit',
    render: () => (
      <>
        {torso('#0f766e', '#134e4a')}
        {/* Schmale Traeger statt Aermel, tiefer Ausschnitt. */}
        <path
          d="M38 74 Q 50 96 62 74 L56.5 72 Q 50 88 43.5 72 Z"
          fill="#0b1120"
          stroke={INK}
          strokeWidth={1.6}
          strokeLinejoin="round"
          opacity={0.5}
        />
        <g stroke="#5eead4" strokeWidth={2.4} fill="none" strokeLinecap="round">
          <path d="M39 74 Q 50 92 61 74" />
          <path d="M31 77 C27 83 25 91 24.5 100" />
          <path d="M69 77 C73 83 75 91 75.5 100" />
        </g>
        <path d="M16 94 Q 50 102 84 94 L84 100 L16 100 Z" fill="#5eead4" opacity={0.45} />
      </>
    ),
  },
  {
    id: 'outfit-yukata',
    label: 'Sommer-Yukata',
    level: 9,
    category: 'outfit',
    render: () => (
      <>
        {torso('#1d4ed8', '#1e3a8a')}
        {kimonoCollar('#2563eb', '#dbeafe')}
        {obi('#f472b6', 90)}
        <path d="M9 90 L91 90" stroke="#fbcfe8" strokeWidth={1.2} opacity={0.9} />
        {/* Streumuster, wie es auf leichten Sommer-Yukata ueblich ist. */}
        <g fill="#bfdbfe" opacity={0.85}>
          {[
            [22, 82, 2.4],
            [30, 94, 1.9],
            [72, 80, 2.2],
            [80, 92, 1.8],
          ].map(([cx, cy, r]) => (
            <g key={`${cx}-${cy}`} transform={`translate(${cx} ${cy})`}>
              <circle cx={0} cy={-r} r={r * 0.62} />
              <circle cx={r} cy={r * 0.3} r={r * 0.62} />
              <circle cx={-r} cy={r * 0.3} r={r * 0.62} />
              <circle cx={0} cy={0} r={r * 0.4} fill="#fde68a" />
            </g>
          ))}
        </g>
      </>
    ),
  },
];

export const HEADGEAR: readonly AvatarPart[] = [
  { id: 'head-none', label: 'Ohne', level: 1, category: 'headgear' },
  {
    id: 'head-band',
    label: 'Ninja-Stirnband',
    level: 1,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M23 33 Q 50 24 77 33 L77 41 Q 50 32 23 41 Z" fill="#1e293b" stroke={INK} strokeWidth={1.9} />
        <rect x={40} y={29} width={20} height={10} rx={2} fill="#cbd5e1" stroke={INK} strokeWidth={1.6} />
        <circle cx={43} cy={34} r={1} fill={INK} />
        <circle cx={57} cy={34} r={1} fill={INK} />
        <path d="M76 35 L91 30 L88 42 Z" fill="#0f172a" stroke={INK} strokeWidth={1.8} />
      </g>
    ),
  },
  {
    id: 'head-trainer-cap',
    label: 'Trainer-Kappe',
    level: 2,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M21 33 C21 12 33 3 50 3 C67 3 79 12 79 33 Z" fill="#dc2626" stroke={INK} strokeWidth={2} />
        <path d="M34 32 C34 20 40 14 50 14 C60 14 66 20 66 32 Z" fill="#ffffff" stroke={INK} strokeWidth={1.6} />
        <path d="M74 29 C93 30 95 38 93 40 L74 40 Z" fill="#ffffff" stroke={INK} strokeWidth={1.9} />
        <path d="M47 24 C47 21 53 21 53 24 C53 27 47 27 47 24 Z" fill="#22c55e" />
      </g>
    ),
  },
  {
    id: 'head-bow',
    label: 'Schleife',
    level: 3,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round" stroke={INK} strokeWidth={1.8}>
        <path d="M62 17 Q 48 9 48 20 Q 48 31 62 23 Z" fill="#f472b6" />
        <path d="M64 17 Q 78 9 78 20 Q 78 31 64 23 Z" fill="#f472b6" />
        <circle cx={63} cy={20} r={4.2} fill="#be185d" />
      </g>
    ),
  },
  {
    id: 'head-cap',
    label: 'Sport-Cap',
    level: 4,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M21 33 C21 13 33 4 50 4 C67 4 79 13 79 33 Z" fill="#1d4ed8" stroke={INK} strokeWidth={2} />
        <path d="M74 29 C92 30 94 37 92 39 L74 39 Z" fill="#1e40af" stroke={INK} strokeWidth={1.9} />
        <path d="M31 15 C37 9 43 7 49 7" stroke="#60a5fa" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'head-beanie',
    label: 'Mütze',
    level: 6,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M21 33 C21 12 33 3 50 3 C67 3 79 12 79 33 Z" fill="#0f766e" stroke={INK} strokeWidth={2} />
        <rect x={20} y={29} width={60} height={10} rx={4} fill="#14b8a6" stroke={INK} strokeWidth={1.9} />
        <circle cx={50} cy={1} r={7} fill="#5eead4" stroke={INK} strokeWidth={1.9} />
      </g>
    ),
  },
  {
    id: 'head-visor',
    label: 'Cyber-Visor',
    level: 8,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M20 37 C20 15 33 6 50 6 C67 6 80 15 80 37 Z" fill="#0f172a" stroke={INK} strokeWidth={2} />
        <rect x={19} y={32} width={62} height={13} rx={6.5} fill="#06b6d4" stroke={INK} strokeWidth={1.9} />
        <rect x={24} y={35} width={19} height={3.5} rx={1.75} fill="#a5f3fc" />
        <circle cx={83} cy={19} r={3.8} fill="#f43f5e" stroke={INK} strokeWidth={1.6} />
      </g>
    ),
  },
  {
    id: 'head-fox-mask',
    label: 'Kitsune-Maske',
    level: 9,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round" stroke={INK} strokeWidth={1.8}>
        <path d="M64 22 L72 8 L78 20 L86 10 L88 26 Q 84 38 72 38 Q 60 38 64 22 Z" fill="#ffffff" />
        <path d="M70 12 L73 18 L68 18 Z" fill="#dc2626" />
        <path d="M82 14 L84 20 L80 20 Z" fill="#dc2626" />
        <path d="M68 28 Q 72 32 76 28" stroke="#dc2626" strokeWidth={1.8} fill="none" />
      </g>
    ),
  },
  {
    id: 'head-helmet',
    label: 'Helm',
    level: 10,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M19 39 C19 11 33 2 50 2 C67 2 81 11 81 39 Z" fill="#64748b" stroke={INK} strokeWidth={2} />
        <rect x={18} y={34} width={64} height={9} fill="#94a3b8" stroke={INK} strokeWidth={1.8} />
        <path d="M44 2 L56 2 L56 34 L44 34 Z" fill="#e2e8f0" opacity={0.6} />
      </g>
    ),
  },
  {
    id: 'head-horns',
    label: 'Dämonenhörner',
    level: 12,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round" stroke={INK} strokeWidth={1.9}>
        <path d="M29 23 C19 17 13 5 13 -3 C25 3 33 11 37 21 Z" fill="#e5e7eb" />
        <path d="M71 23 C81 17 87 5 87 -3 C75 3 67 11 63 21 Z" fill="#e5e7eb" />
        <path d="M22 33 Q 50 25 78 33 L78 40 Q 50 32 22 40 Z" fill="#7f1d1d" />
      </g>
    ),
  },
  {
    id: 'head-laurel',
    label: 'Lorbeerkranz',
    level: 14,
    category: 'headgear',
    render: () => (
      <g fill="#22c55e" stroke={INK} strokeWidth={1.4}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse
            key={`l${i}`}
            cx={24 + i * 3.5}
            cy={37 - i * 4.3}
            rx={5.2}
            ry={3}
            transform={`rotate(${-55 + i * 8} ${24 + i * 3.5} ${37 - i * 4.3})`}
          />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse
            key={`r${i}`}
            cx={76 - i * 3.5}
            cy={37 - i * 4.3}
            rx={5.2}
            ry={3}
            transform={`rotate(${55 - i * 8} ${76 - i * 3.5} ${37 - i * 4.3})`}
          />
        ))}
      </g>
    ),
  },
  {
    id: 'head-halo',
    label: 'Heiligenschein',
    level: 17,
    category: 'headgear',
    render: () => (
      <>
        <ellipse cx={50} cy={3} rx={21} ry={6} fill="none" stroke="#fde047" strokeWidth={5.5} />
        <ellipse cx={50} cy={3} rx={21} ry={6} fill="none" stroke="#fffbeb" strokeWidth={1.8} />
      </>
    ),
  },
  {
    id: 'head-crown',
    label: 'Krone',
    level: 20,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round" stroke={INK} strokeWidth={1.9}>
        <path d="M24 27 L28 7 L37 20 L50 1 L63 20 L72 7 L76 27 Z" fill="#fbbf24" />
        <rect x={23} y={25} width={54} height={9} rx={2.5} fill="#f59e0b" />
        <circle cx={50} cy={29.5} r={3.2} fill="#ef4444" />
      </g>
    ),
  },
  {
    id: 'head-astro',
    label: 'Astronautenhelm',
    level: 24,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round">
        <circle cx={50} cy={39} r={34} fill="#e2e8f0" opacity={0.3} stroke="#f1f5f9" strokeWidth={3.6} />
        <path d="M25 25 C33 15 45 11 57 14 C45 19 35 29 31 41 Z" fill="#fff" opacity={0.55} />
        <rect x={12} y={43} width={10} height={16} rx={4} fill="#94a3b8" stroke={INK} strokeWidth={1.7} />
        <rect x={78} y={43} width={10} height={16} rx={4} fill="#94a3b8" stroke={INK} strokeWidth={1.7} />
      </g>
    ),
  },
  {
    id: 'head-crystal',
    label: 'Kristallkrone',
    level: 28,
    category: 'headgear',
    render: () => (
      <g strokeLinejoin="round" stroke={INK} strokeWidth={1.9}>
        <path d="M24 27 L26 5 L37 19 L50 -3 L63 19 L74 5 L76 27 Z" fill="#a78bfa" />
        <path d="M50 -3 L63 19 L50 24 Z" fill="#ddd6fe" stroke="none" />
        <path d="M26 5 L37 19 L29 23 Z" fill="#c4b5fd" stroke="none" />
        <rect x={23} y={25} width={54} height={9} rx={2.5} fill="#7c3aed" />
        <circle cx={50} cy={29.5} r={3.4} fill="#22d3ee" />
      </g>
    ),
  },
];

export const ACCESSORIES: readonly AvatarPart[] = [
  { id: 'acc-none', label: 'Ohne', level: 1, category: 'accessory' },
  {
    id: 'acc-earrings',
    label: 'Ohrringe',
    level: 2,
    category: 'accessory',
    render: () => (
      <g stroke={INK} strokeWidth={1.5}>
        <circle cx={23} cy={53} r={3.6} fill="#fbbf24" />
        <circle cx={77} cy={53} r={3.6} fill="#fbbf24" />
      </g>
    ),
  },
  {
    id: 'acc-glasses',
    label: 'Anime-Brille',
    level: 3,
    category: 'accessory',
    render: () => (
      <g strokeLinejoin="round">
        <rect x={27} y={37} width={21} height={16} rx={5} fill="#0f172a" opacity={0.84} stroke={INK} strokeWidth={1.8} />
        <rect x={52} y={37} width={21} height={16} rx={5} fill="#0f172a" opacity={0.84} stroke={INK} strokeWidth={1.8} />
        <path d="M48 45 L52 45" stroke={INK} strokeWidth={2.4} />
        <path d="M30 41 L42 41" stroke="#7dd3fc" strokeWidth={2.2} strokeLinecap="round" opacity={0.9} />
        <path d="M55 41 L67 41" stroke="#7dd3fc" strokeWidth={2.2} strokeLinecap="round" opacity={0.6} />
      </g>
    ),
  },
  {
    id: 'acc-medal',
    label: 'Medaille',
    level: 5,
    category: 'accessory',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M42 76 L50 88 L58 76" stroke="#dc2626" strokeWidth={3.2} fill="none" />
        <circle cx={50} cy={92} r={8} fill="#fbbf24" stroke={INK} strokeWidth={1.9} />
        <path
          d="M50 87.5 L51.6 90.5 L54.9 91 L52.5 93.2 L53.1 96.4 L50 94.9 L46.9 96.4 L47.5 93.2 L45.1 91 L48.4 90.5 Z"
          fill="#fff7ed"
        />
      </g>
    ),
  },
  {
    id: 'acc-scarf',
    label: 'Heldenschal',
    level: 7,
    category: 'accessory',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M33 75 Q 50 85 67 75 L67 83 Q 50 93 33 83 Z" fill="#7c3aed" stroke={INK} strokeWidth={1.9} />
        <path d="M63 82 L73 100 L63 100 L58 85 Z" fill="#6d28d9" stroke={INK} strokeWidth={1.8} />
      </g>
    ),
  },
  {
    id: 'acc-headphones',
    label: 'Anime-Kopfhörer',
    level: 9,
    category: 'accessory',
    render: () => (
      <g strokeLinejoin="round">
        <path d="M19 43 C19 15 33 5 50 5 C67 5 81 15 81 43" stroke={INK} strokeWidth={5.8} fill="none" />
        <path d="M19 43 C19 16 33 7 50 7 C67 7 81 16 81 43" stroke="#f43f5e" strokeWidth={3.8} fill="none" />
        <rect x={12} y={39} width={13} height={19} rx={5.5} fill="#e11d48" stroke={INK} strokeWidth={1.9} />
        <rect x={75} y={39} width={13} height={19} rx={5.5} fill="#e11d48" stroke={INK} strokeWidth={1.9} />
      </g>
    ),
  },
  {
    id: 'acc-mask',
    label: 'Heldenmaske',
    level: 11,
    category: 'accessory',
    render: () => (
      <g strokeLinejoin="round">
        <path
          d="M23 33 Q 50 28 77 33 Q 76 52 63 53 Q 56 53 50 47 Q 44 53 37 53 Q 24 52 23 33 Z"
          fill="#1d4ed8"
          stroke={INK}
          strokeWidth={1.9}
        />
        <path d="M30 40 Q 38 37 45 42 Q 38 46 30 43 Z" fill="#ffffff" />
        <path d="M70 40 Q 62 37 55 42 Q 62 46 70 43 Z" fill="#ffffff" />
      </g>
    ),
  },
  {
    id: 'acc-cape',
    label: 'Heldenumhang',
    level: 13,
    category: 'accessory',
    behind: () => (
      <path
        d="M11 100 Q 7 77 29 69 L50 77 L71 69 Q 93 77 89 100 Z"
        fill="#b91c1c"
        stroke={INK}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    ),
    render: () => (
      <path
        d="M29 69 Q 50 79 71 69 L68 77 Q 50 86 32 77 Z"
        fill="#dc2626"
        stroke={INK}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    ),
  },
  {
    id: 'acc-lightning',
    label: 'Blitz-Aura',
    level: 15,
    category: 'accessory',
    behind: () => (
      <g fill="#facc15" stroke={INK} strokeWidth={1.7} strokeLinejoin="round">
        <path d="M9 23 L19 23 L13 37 L23 37 L6 62 L13 42 L3 42 Z" />
        <path d="M91 23 L81 23 L87 37 L77 37 L94 62 L87 42 L97 42 Z" />
      </g>
    ),
  },
  {
    id: 'acc-flames',
    label: 'Flammenaura',
    level: 18,
    category: 'accessory',
    behind: () => (
      <g stroke={INK} strokeWidth={1.6} strokeLinejoin="round">
        <path d="M3 100 Q -1 67 11 47 Q 11 65 20 54 Q 18 77 27 67 Q 25 87 32 100 Z" fill="#f97316" />
        <path d="M97 100 Q 101 67 89 47 Q 89 65 80 54 Q 82 77 73 67 Q 75 87 68 100 Z" fill="#f97316" />
        <path d="M8 100 Q 6 77 15 61 Q 15 79 23 72 Q 21 88 26 100 Z" fill="#fde047" stroke="none" />
      </g>
    ),
  },
  {
    id: 'acc-wings',
    label: 'Engelsflügel',
    level: 21,
    category: 'accessory',
    behind: () => (
      <g fill="#eff6ff" stroke={INK} strokeWidth={1.8} strokeLinejoin="round">
        <path d="M17 98 Q -5 77 3 49 Q 17 59 27 69 Q 22 83 17 98 Z" />
        <path d="M83 98 Q 105 77 97 49 Q 83 59 73 69 Q 78 83 83 98 Z" />
        <path d="M9 61 Q 17 69 21 77" stroke="#bfdbfe" strokeWidth={1.6} fill="none" />
        <path d="M91 61 Q 83 69 79 77" stroke="#bfdbfe" strokeWidth={1.6} fill="none" />
      </g>
    ),
  },
  {
    id: 'acc-jetpack',
    label: 'Jetpack',
    level: 23,
    category: 'accessory',
    behind: () => (
      <g stroke={INK} strokeWidth={1.8} strokeLinejoin="round">
        <rect x={7} y={63} width={16} height={29} rx={6} fill="#475569" />
        <rect x={77} y={63} width={16} height={29} rx={6} fill="#475569" />
        <path d="M15 91 Q 10 99 15 99 Q 20 99 15 91 Z" fill="#f97316" />
        <path d="M85 91 Q 80 99 85 99 Q 90 99 85 91 Z" fill="#f97316" />
      </g>
    ),
  },
  {
    id: 'acc-aura',
    label: 'Super-Ki-Aura',
    level: 26,
    category: 'accessory',
    behind: () => (
      <>
        <circle cx={50} cy={50} r={48} fill="#22d3ee" opacity={0.16} />
        <circle cx={50} cy={50} r={47} fill="none" stroke="#22d3ee" strokeWidth={3.2} opacity={0.75} />
        <circle cx={50} cy={50} r={41} fill="none" stroke="#a78bfa" strokeWidth={2.2} opacity={0.6} />
      </>
    ),
  },
  {
    id: 'acc-dragon',
    label: 'Drachenschwingen',
    level: 30,
    category: 'accessory',
    behind: () => (
      <g stroke={INK} strokeWidth={1.9} strokeLinejoin="round">
        <path d="M21 98 Q -7 75 1 41 Q 11 55 19 53 Q 14 67 27 65 Q 23 81 31 79 Q 26 89 21 98 Z" fill="#7f1d1d" />
        <path d="M79 98 Q 107 75 99 41 Q 89 55 81 53 Q 86 67 73 65 Q 77 81 69 79 Q 74 89 79 98 Z" fill="#7f1d1d" />
        <path d="M19 90 Q 3 71 7 47 Q 14 59 20 58 Q 18 71 27 69 Z" fill="#dc2626" stroke="none" />
        <path d="M81 90 Q 97 71 93 47 Q 86 59 80 58 Q 82 71 73 69 Z" fill="#dc2626" stroke="none" />
      </g>
    ),
  },
];

export const AVATAR_PARTS: Record<AvatarCategory, readonly AvatarPart[]> = {
  background: BACKGROUNDS,
  skin: SKINS,
  face: FACES,
  hair: HAIRS,
  outfit: OUTFITS,
  headgear: HEADGEAR,
  accessory: ACCESSORIES,
};

export const ALL_AVATAR_PARTS: readonly AvatarPart[] = AVATAR_CATEGORIES.flatMap(
  (category) => AVATAR_PARTS[category],
);

export function partById(category: AvatarCategory, id: string): AvatarPart | null {
  return AVATAR_PARTS[category].find((p) => p.id === id) ?? null;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  background: 'bg-slate',
  skin: 'skin-1',
  face: 'face-friendly',
  hair: 'hair-ichigo',
  outfit: 'outfit-tee',
  headgear: 'head-none',
  accessory: 'acc-none',
};

export function normalizeAvatar(config: Partial<AvatarConfig> | null | undefined): AvatarConfig {
  const result = { ...DEFAULT_AVATAR };
  if (!config) return result;
  for (const category of AVATAR_CATEGORIES) {
    const id = config[category];
    if (id && partById(category, id)) result[category] = id;
  }
  return result;
}
