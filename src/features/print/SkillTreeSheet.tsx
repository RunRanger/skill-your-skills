import type { SkillGraph, SkillNode } from '../../domain/types';
import type { BoxSize, TreeLayout } from './treeLayout';
import {
  CRITERIA_UNITS,
  TITLE_UNITS,
  charsPerLine,
  wrapText,
  type SheetBand,
  type SheetVariant,
} from './printSheet';

/**
 * Bewusst reines SVG statt React Flow: das Diagramm skaliert ueber die viewBox
 * verlustfrei auf jede Blattgroesse und braucht keine Transformationen, die
 * beim Drucken gern verrutschen.
 */
const INK = '#111827';
const MUTED = '#6b7280';
const LINE = '#9ca3af';
const BOX_BORDER = '#cbd5e1';
const DONE = '#0f9d63';
const DONE_FILL = '#eafaf2';

interface SkillBoxProps {
  node: SkillNode;
  x: number;
  y: number;
  size: BoxSize;
  variant: SheetVariant;
  done: boolean;
}

function SkillBox({ node, x, y, size, variant, done }: SkillBoxProps) {
  const compact = variant === 'compact';
  const pad = compact ? 7 : 10;
  const check = compact ? 14 : 16;
  const titleSize = TITLE_UNITS[variant];

  // Eine Zeile je Skill im Kompaktbogen: Kaestchen, Emoji, Titel, XP. Der
  // Titel bekommt zwei Zeilen, damit lange Namen nicht abgeschnitten werden.
  const titleX = x + pad + check + (compact ? 20 : 24);
  const xpWidth = compact ? 30 : 34;
  const titleWidth = size.width - (titleX - x) - xpWidth;
  const titleLines = wrapText(node.title, charsPerLine(titleWidth, titleSize), 2);
  const titleTop = compact
    ? y + size.height / 2 - (titleLines.length - 1) * (titleSize + 1.5) * 0.5 + titleSize * 0.36
    : y + pad + 11;

  const criteriaLines = compact
    ? []
    : wrapText(
        node.criteria || node.description,
        charsPerLine(size.width - 2 * pad, CRITERIA_UNITS),
        2,
      );

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={size.width}
        height={size.height}
        rx={compact ? 7 : 10}
        fill={done ? DONE_FILL : '#ffffff'}
        stroke={done ? DONE : BOX_BORDER}
        strokeWidth={done ? 1.6 : 1}
      />

      <g>
        <rect
          x={x + pad}
          y={y + (compact ? (size.height - check) / 2 : pad)}
          width={check}
          height={check}
          rx={3}
          fill="#ffffff"
          stroke={done ? DONE : INK}
          strokeWidth={done ? 1.6 : 1.2}
        />
        {done &&
          (() => {
            const cx = x + pad;
            const cy = y + (compact ? (size.height - check) / 2 : pad);
            return (
              <path
                d={`M ${cx + check * 0.24} ${cy + check * 0.53} L ${cx + check * 0.43} ${cy + check * 0.73} L ${cx + check * 0.78} ${cy + check * 0.28}`}
                fill="none"
                stroke={DONE}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })()}
      </g>

      <text
        x={x + pad + check + 4}
        y={y + (compact ? size.height / 2 + 4 : pad + 12)}
        fontSize={compact ? 12 : 13}
      >
        {node.emoji}
      </text>

      {titleLines.map((line, index) => (
        <text
          key={index}
          x={titleX}
          y={titleTop + index * (titleSize + 1.5)}
          fontSize={titleSize}
          fontWeight={700}
          fill={INK}
        >
          {line}
        </text>
      ))}

      {criteriaLines.map((line, index) => (
        <text
          key={index}
          x={x + pad}
          y={y + 52 + index * (CRITERIA_UNITS + 2.5)}
          fontSize={CRITERIA_UNITS}
          fill={MUTED}
        >
          {line}
        </text>
      ))}

      <text
        x={x + size.width - pad}
        y={compact ? y + size.height / 2 + 3 : y + size.height - pad}
        fontSize={compact ? 8 : 8.5}
        fontWeight={700}
        fill={done ? DONE : MUTED}
        textAnchor="end"
      >
        {node.xp}
      </text>
    </g>
  );
}

export interface SkillTreeSheetProps {
  graph: SkillGraph;
  layout: TreeLayout;
  size: BoxSize;
  variant: SheetVariant;
  /** Waagerechter Ausschnitt fuer dieses Blatt — die viewBox schneidet den Rest ab. */
  band: SheetBand;
  /** nodeId -> Zeitpunkt. Leer bei Templates: dann sind alle Kaestchen offen. */
  completed?: Record<string, string>;
}

export function SkillTreeSheet({
  graph,
  layout,
  size,
  variant,
  band,
  completed = {},
}: SkillTreeSheetProps) {
  return (
    <svg
      viewBox={`0 ${band.top} ${layout.width} ${band.height}`}
      width="100%"
      role="img"
      aria-label="Skill-Tree zum Abhaken"
      style={{ display: 'block', height: 'auto', fontFamily: '"Inter", "Segoe UI", sans-serif' }}
    >
      {graph.edges.map((edge) => {
        const source = layout.positionOf.get(edge.source);
        const target = layout.positionOf.get(edge.target);
        if (!source || !target) return null;
        const sx = source.x + size.width / 2;
        const sy = source.y + size.height;
        const tx = target.x + size.width / 2;
        const ty = target.y;
        const bend = Math.max(8, (ty - sy) / 2);
        return (
          <path
            key={edge.id}
            d={`M ${sx} ${sy} C ${sx} ${sy + bend}, ${tx} ${ty - bend}, ${tx} ${ty}`}
            fill="none"
            stroke={LINE}
            strokeWidth={1}
          />
        );
      })}

      {layout.nodes.map(({ node, x, y }) => (
        <SkillBox
          key={node.id}
          node={node}
          x={x}
          y={y}
          size={size}
          variant={variant}
          done={Boolean(completed[node.id])}
        />
      ))}
    </svg>
  );
}
