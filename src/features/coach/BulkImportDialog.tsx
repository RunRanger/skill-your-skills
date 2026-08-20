import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import { useBackend } from '../../data/backendContext';
import { emptyGraph } from '../../domain/graph';
import { adoptTemplate } from '../../domain/templateSync';
import { newId } from '../../data/backend';
import type { SkillTemplate } from '../../domain/types';
import { ACCENT_COLORS, ATHLETE_EMOJIS } from './athleteMeta';

export interface BulkImportDialogProps {
  open: boolean;
  onClose: () => void;
  teamId: string;
  templates: SkillTemplate[];
  /** Namen, die im Team schon existieren — nur fuer den Duplikat-Hinweis. */
  existingNames: string[];
}

interface ImportResult {
  name: string;
  ok: boolean;
  error?: string;
}

/**
 * Zerlegt eingefuegten Text in Namen: eine Zeile pro Name, wie beim Kopieren
 * einer Spalte aus Excel oder Google Sheets ueblich. Wurden mehrere Spalten
 * mitkopiert (Tab-getrennt), zaehlt nur die erste. Doppelte Zeilen (z. B. weil
 * versehentlich zweimal eingefuegt) werden beim Erkennen schon aussortiert.
 */
function parseNames(raw: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const name = line.split('\t')[0].trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

/**
 * Legt aus einer eingefuegten Namensliste mehrere Athleten auf einmal an.
 * Bewusst sequentiell statt Promise.all: so laesst sich der Fortschritt zeigen
 * und ein einzelner Fehler bricht nicht die ganze Liste ab.
 */
export function BulkImportDialog({
  open,
  onClose,
  teamId,
  templates,
  existingNames,
}: BulkImportDialogProps) {
  const { backend, reload } = useBackend();
  const [raw, setRaw] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ImportResult[] | null>(null);

  const names = useMemo(() => parseNames(raw), [raw]);
  const lineCount = useMemo(() => raw.split(/\r?\n/).filter((l) => l.trim()).length, [raw]);
  const duplicateCount = lineCount - names.length;
  const existingLower = useMemo(
    () => new Set(existingNames.map((n) => n.toLowerCase())),
    [existingNames],
  );

  const reset = () => {
    setRaw('');
    setTemplateId('');
    setResults(null);
    setProgress(0);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const removeName = (name: string) => {
    setRaw((current) =>
      current
        .split(/\r?\n/)
        .filter((line) => line.split('\t')[0].trim().toLowerCase() !== name.toLowerCase())
        .join('\n'),
    );
  };

  const runImport = async () => {
    setBusy(true);
    setProgress(0);
    const template = templates.find((t) => t.id === templateId);
    const outcomes: ImportResult[] = [];

    for (const name of names) {
      try {
        await backend.createAthlete({
          name,
          teamId,
          emoji: ATHLETE_EMOJIS[outcomes.length % ATHLETE_EMOJIS.length],
          accentColor: ACCENT_COLORS[outcomes.length % ACCENT_COLORS.length],
          graph: template ? adoptTemplate(template, newId) : emptyGraph(),
          completed: {},
        });
        outcomes.push({ name, ok: true });
      } catch (e) {
        outcomes.push({ name, ok: false, error: e instanceof Error ? e.message : String(e) });
      }
      setProgress(outcomes.length);
    }

    reload();
    setBusy(false);

    if (outcomes.every((o) => o.ok)) {
      reset();
      onClose();
    } else {
      setResults(outcomes);
    }
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <DialogTitle>Athleten aus Liste importieren</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {!results && (
            <>
              <TextField
                label="Namen"
                placeholder={
                  'Ein Name pro Zeile — direkt aus Excel oder Google Sheets kopieren und hier einfügen.\n\nMaya Schmidt\nLeon Weber\nEmma Fischer'
                }
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                multiline
                minRows={10}
                maxRows={14}
                fullWidth
                autoFocus
                disabled={busy}
              />

              <TextField
                select
                label="Skill-Tree Entwurf"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                helperText="Gilt für alle importierten Athleten und lässt sich danach einzeln anpassen."
                fullWidth
                disabled={busy}
              >
                <MenuItem value="">Leerer Baum</MenuItem>
                {templates.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.name} ({t.graph.nodes.length} Skills)
                  </MenuItem>
                ))}
              </TextField>

              {names.length > 0 && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    {names.length} Athlet{names.length === 1 ? '' : 'en'} erkannt
                    {duplicateCount > 0 ? ` · ${duplicateCount} doppelt übersprungen` : ''}
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={0.5}
                    useFlexGap
                    sx={{ flexWrap: 'wrap', mt: 0.5, maxHeight: 140, overflow: 'auto', pr: 0.5 }}
                  >
                    {names.map((name) => (
                      <Chip
                        key={name}
                        size="small"
                        label={name}
                        color={existingLower.has(name.toLowerCase()) ? 'warning' : 'default'}
                        onDelete={busy ? undefined : () => removeName(name)}
                      />
                    ))}
                  </Stack>
                  {names.some((n) => existingLower.has(n.toLowerCase())) && (
                    <Typography variant="caption" color="warning.main" sx={{ display: 'block', mt: 0.5 }}>
                      Orange markierte Namen gibt es im Team schon — werden trotzdem neu angelegt.
                    </Typography>
                  )}
                </Box>
              )}

              {busy && (
                <Box>
                  <LinearProgress variant="determinate" value={(progress / names.length) * 100} />
                  <Typography variant="caption" color="text.secondary">
                    {progress} / {names.length} angelegt …
                  </Typography>
                </Box>
              )}
            </>
          )}

          {results && (
            <Stack spacing={1}>
              <Alert severity={results.every((r) => r.ok) ? 'success' : 'warning'}>
                {results.filter((r) => r.ok).length} von {results.length} Athleten angelegt.
              </Alert>
              <Stack spacing={0.5} sx={{ maxHeight: 260, overflow: 'auto' }}>
                {results.map((r) => (
                  <Stack key={r.name} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    {r.ok ? (
                      <CheckCircleIcon fontSize="small" color="success" />
                    ) : (
                      <ErrorIcon fontSize="small" color="error" />
                    )}
                    <Typography variant="body2" sx={{ flex: 1 }}>
                      {r.name}
                    </Typography>
                    {!r.ok && (
                      <Typography variant="caption" color="error">
                        {r.error}
                      </Typography>
                    )}
                  </Stack>
                ))}
              </Stack>
            </Stack>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        {results ? (
          <Button
            variant="contained"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Schließen
          </Button>
        ) : (
          <>
            <Button onClick={close} disabled={busy}>
              Abbrechen
            </Button>
            <Button
              variant="contained"
              startIcon={<GroupAddIcon />}
              onClick={runImport}
              disabled={busy || names.length === 0}
            >
              {names.length > 0
                ? `${names.length} Athlet${names.length === 1 ? '' : 'en'} anlegen`
                : 'Athleten anlegen'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
