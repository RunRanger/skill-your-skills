import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  Slider,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import { useQuery } from '../../data/hooks';
import { computeProgress } from '../../domain/graph';
import type { Athlete } from '../../domain/types';
import { printDate } from './printSheet';
import { QrCode } from './QrCode';

/**
 * Zettel zum Ausschneiden: je Athlet Name und QR-Code auf seinen persoenlichen
 * Link. Genau dafuer gedacht, dass eine Trainingsgruppe die Karten einmal
 * bekommt und sich danach ohne Login einloggt.
 *
 * `:teamId` ist entweder eine Team-ID oder `alle` — der Coach druckt sein Team,
 * der Admin bei Bedarf alles.
 */
export function AthleteQrPage() {
  const { teamId = 'alle' } = useParams();
  const scope = teamId === 'alle' ? undefined : teamId;

  const athletesQuery = useQuery((b) => b.listAthletes({ teamId: scope }), [teamId]);
  const teamQuery = useQuery(
    (b) => (scope ? b.getTeam(scope) : Promise.resolve(null)),
    [teamId],
  );

  const [columns, setColumns] = useState(3);
  const [withProgress, setWithProgress] = useState(true);

  const athletes = useMemo(
    () => [...(athletesQuery.data ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'de')),
    [athletesQuery.data],
  );
  const team = teamQuery.data;

  const pageCss = `
    @page { size: A4 portrait; margin: 10mm; }
    @media print {
      html, body { background: #ffffff !important; background-image: none !important; }
      .print-hide { display: none !important; }
      .qr-sheet {
        margin: 0 !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        max-width: none !important;
        width: 100% !important;
      }
      .qr-card { break-inside: avoid; }
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  `;

  if (athletesQuery.loading && !athletesQuery.data) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!athletes.length) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">In diesem Team gibt es noch keine Athleten.</Alert>
      </Box>
    );
  }

  // Der Link muss den Ausdruck ueberleben: er zeigt auf denselben Host, von dem
  // der Coach gerade druckt.
  const linkFor = (athlete: Athlete) => `${window.location.origin}/a/${athlete.id}`;
  const qrMm = columns >= 4 ? 30 : columns === 3 ? 38 : 52;

  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 2, md: 4 } }}>
      <style>{pageCss}</style>

      <Stack
        className="print-hide"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={3}
        sx={{ maxWidth: 900, mx: 'auto', px: 2, pb: 2, alignItems: { sm: 'center' } }}
      >
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {athletes.length} Karten · A4 hoch · zum Ausschneiden
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Jeder QR-Code führt direkt in die persönliche Ansicht — kein Login nötig. Die Karten
            also nur an die jeweilige Person geben.
          </Typography>
        </Box>
        <Box sx={{ width: 160 }}>
          <Typography variant="caption" color="text.secondary">
            Karten pro Reihe
          </Typography>
          <Slider
            size="small"
            min={2}
            max={4}
            step={1}
            marks
            value={columns}
            onChange={(_, v) => setColumns(v as number)}
          />
        </Box>
        <FormControlLabel
          control={
            <Switch
              size="small"
              checked={withProgress}
              onChange={(e) => setWithProgress(e.target.checked)}
            />
          }
          label="Level zeigen"
        />
        <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
          Drucken
        </Button>
      </Stack>

      <Box
        className="qr-sheet"
        sx={{
          maxWidth: 900,
          mx: 'auto',
          bgcolor: '#ffffff',
          color: '#111827',
          borderRadius: 2,
          boxShadow: 6,
          p: { xs: 2, md: 3 },
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'flex-end', borderBottom: '1.5px solid #111827', pb: 1, mb: 2 }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 18, fontWeight: 800, lineHeight: 1.2 }}>
              Athleten-Links{team ? ` · ${team.emoji} ${team.name}` : ''}
            </Typography>
            <Typography sx={{ fontSize: 11, color: '#6b7280' }}>
              Code scannen und loslegen
            </Typography>
          </Box>
          <Typography sx={{ fontSize: 10, color: '#6b7280', flexShrink: 0 }}>
            {athletes.length} Athleten · {printDate()}
          </Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(${columns}, 1fr)`,
            gap: 1.5,
          }}
        >
          {athletes.map((athlete) => {
            const progress = computeProgress(athlete);
            return (
              <Stack
                key={athlete.id}
                className="qr-card"
                spacing={0.5}
                sx={{
                  alignItems: 'center',
                  textAlign: 'center',
                  border: '1px dashed #9ca3af',
                  borderRadius: 1.5,
                  p: 1.25,
                }}
              >
                <Typography
                  sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2, wordBreak: 'break-word' }}
                >
                  {athlete.emoji} {athlete.name}
                </Typography>
                <QrCode value={linkFor(athlete)} sizeMm={qrMm} />
                {withProgress && (
                  <Typography sx={{ fontSize: 9.5, color: '#6b7280' }}>
                    Level {progress.level} · {progress.doneCount}/{progress.totalCount} Skills
                  </Typography>
                )}
                <Typography sx={{ fontSize: 7.5, color: '#9ca3af', wordBreak: 'break-all' }}>
                  {linkFor(athlete)}
                </Typography>
              </Stack>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}
