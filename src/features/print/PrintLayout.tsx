import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import type { SkillGraph } from '../../domain/types';
import { SkillTreeSheet } from './SkillTreeSheet';
import { MIN_TITLE_PT, planSheet, printDate, type SheetVariant } from './printSheet';

export interface PrintLayoutProps {
  title: string;
  subtitle?: string;
  /** Kurze Angaben fuer die Kopfzeile, z. B. "Level 3" oder "8 Skills". */
  meta?: string[];
  graph: SkillGraph;
  completed?: Record<string, string>;
}

/**
 * Eigene Seite statt Dialog: so laesst sich der Ausdruck in einem neuen Tab
 * oeffnen, ohne die laufende Bearbeitung zu stoeren, und das Blatt enthaelt
 * nichts von der dunklen App-Oberflaeche.
 */
export function PrintLayout({ title, subtitle, meta = [], graph, completed }: PrintLayoutProps) {
  const [variant, setVariant] = useState<SheetVariant>('compact');
  const empty = graph.nodes.length === 0;
  const plan = planSheet(graph, variant);
  const pages = plan.bands.length;

  const pageCss = `
    @page { size: A4 ${plan.landscape ? 'landscape' : 'portrait'}; margin: 12mm; }
    @media print {
      html, body {
        background: #ffffff !important;
        background-image: none !important;
      }
      .print-hide { display: none !important; }
      .print-sheet {
        margin: 0 !important;
        padding: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        max-width: none !important;
        width: 100% !important;
        break-after: page;
      }
      .print-sheet:last-of-type { break-after: auto; }
      * {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  `;

  if (empty) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          Dieser Baum hat noch keine Skills — es gibt nichts zu drucken.
        </Alert>
      </Box>
    );
  }

  const header = (index: number) => (
    <Stack
      direction="row"
      spacing={2}
      sx={{ alignItems: 'flex-end', borderBottom: '1.5px solid #111827', pb: 1, mb: 1.5 }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 18, fontWeight: 800, color: '#111827', lineHeight: 1.2 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ fontSize: 11, color: '#6b7280' }}>{subtitle}</Typography>
        )}
      </Box>
      <Typography sx={{ fontSize: 10, color: '#6b7280', textAlign: 'right', flexShrink: 0 }}>
        {[
          ...meta,
          printDate(),
          ...(pages > 1 ? [`Blatt ${index + 1}/${pages}`] : []),
        ].join(' · ')}
      </Typography>
    </Stack>
  );

  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 2, md: 4 } }}>
      <style>{pageCss}</style>

      <Stack
        className="print-hide"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ maxWidth: 900, mx: 'auto', px: 2, pb: 2, alignItems: { sm: 'center' } }}
      >
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" color="text.secondary">
            A4 {plan.landscape ? 'quer' : 'hoch'} ·{' '}
            {pages === 1 ? 'ein Blatt' : `${pages} Blätter`} · Titel ca.{' '}
            {plan.titlePt.toFixed(0)} pt
          </Typography>
          {plan.titlePt < MIN_TITLE_PT && (
            <Typography variant="caption" color="warning.main">
              Der Baum ist für A4 zu breit — die Schrift wird klein.
              {variant === 'detailed' ? ' Ohne Kriterien wird es größer, oder i' : ' I'}m
              Druckdialog A3 wählen.
            </Typography>
          )}
          {pages > 1 && plan.titlePt >= MIN_TITLE_PT && (
            <Typography variant="caption" color="text.secondary">
              Auf einem Blatt wäre die Schrift zu klein geworden, deshalb {pages} Blätter.
            </Typography>
          )}
        </Box>
        <FormControlLabel
          control={
            <Switch
              size="small"
              checked={variant === 'detailed'}
              onChange={(e) => setVariant(e.target.checked ? 'detailed' : 'compact')}
            />
          }
          label="Kriterien mitdrucken"
        />
        <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
          Drucken
        </Button>
      </Stack>

      {plan.bands.map((band, index) => (
        <Box
          key={band.top}
          className="print-sheet"
          sx={{
            maxWidth: 900,
            mx: 'auto',
            mb: 3,
            bgcolor: '#ffffff',
            color: '#111827',
            borderRadius: 2,
            boxShadow: 6,
            p: { xs: 2, md: 3 },
          }}
        >
          {header(index)}
          <SkillTreeSheet
            graph={graph}
            layout={plan.layout}
            size={plan.size}
            variant={plan.variant}
            band={band}
            completed={completed}
          />
        </Box>
      ))}
    </Box>
  );
}
