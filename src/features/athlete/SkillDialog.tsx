import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  TextField,
  Typography,
  alpha,
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import SendIcon from '@mui/icons-material/Send';
import UndoIcon from '@mui/icons-material/Undo';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import StarIcon from '@mui/icons-material/Star';
import type { Athlete, SkillNode, SkillRequest, SkillState } from '../../domain/types';
import { parentsOf } from '../../domain/graph';
import { skillColors } from '../../theme';

export interface SkillDialogProps {
  open: boolean;
  skill: SkillNode | null;
  state: SkillState;
  athlete: Athlete;
  openRequest: SkillRequest | null;
  onClose: () => void;
  onRequest: (skill: SkillNode, message: string) => Promise<void>;
  onWithdraw: (request: SkillRequest) => Promise<void>;
}

export function SkillDialog({
  open,
  skill,
  state,
  athlete,
  openRequest,
  onClose,
  onRequest,
  onWithdraw,
}: SkillDialogProps) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMessage('');
      setError(null);
    }
  }, [open, skill?.id]);

  if (!skill) return null;

  const color = state === 'available' ? athlete.accentColor : skillColors[state];
  const recommended = Boolean(athlete.recommended?.[skill.id]);
  const missing = parentsOf(athlete.graph, skill.id)
    .filter((id) => !athlete.completed[id])
    .map((id) => athlete.graph.nodes.find((n) => n.id === id)?.title ?? id);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box sx={{ fontSize: 34 }}>{skill.emoji || '⭐'}</Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" sx={{ lineHeight: 1.2 }}>
              {skill.title}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
              <Chip
                size="small"
                label={`${skill.xp} XP`}
                sx={{ bgcolor: alpha(color, 0.18), color, border: `1px solid ${alpha(color, 0.5)}` }}
              />
              {state === 'done' && (
                <Chip
                  size="small"
                  icon={<CheckCircleIcon />}
                  color="success"
                  label={`Bestätigt am ${new Date(athlete.completed[skill.id]).toLocaleDateString('de-DE')}`}
                />
              )}
              {recommended && state !== 'done' && (
                <Chip size="small" icon={<StarIcon />} color="warning" label="Coach-Empfehlung" />
              )}
            </Stack>
          </Box>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          {recommended && state !== 'done' && (
            <Alert severity="info" icon={<StarIcon fontSize="inherit" />}>
              Dein Coach empfiehlt dir diesen Skill als Nächstes.
            </Alert>
          )}
          {skill.description && <Typography>{skill.description}</Typography>}
          {skill.criteria && (
            <Box>
              <Typography variant="overline" color="text.secondary">
                Das muss sitzen
              </Typography>
              <Typography>{skill.criteria}</Typography>
            </Box>
          )}

          <Divider />

          {state === 'locked' && (
            <Alert severity="info" icon={<LockIcon />}>
              Noch gesperrt. Vorher brauchst du: <strong>{missing.join(', ')}</strong>
            </Alert>
          )}

          {state === 'requested' && openRequest && (
            <Alert severity="warning">
              Anfrage läuft seit {new Date(openRequest.createdAt).toLocaleString('de-DE')}. Dein Coach
              hat sie noch nicht bestätigt.
            </Alert>
          )}

          {state === 'done' && (
            <Alert severity="success">Sitzt. Weiter zum nächsten Skill im Baum.</Alert>
          )}

          {state === 'available' && (
            <TextField
              label="Nachricht an den Coach (optional)"
              placeholder="z. B. Video im Gruppenchat, gestern im Training gehalten …"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              multiline
              minRows={2}
              fullWidth
            />
          )}

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={busy}>
          Schließen
        </Button>
        {state === 'available' && (
          <Button
            variant="contained"
            startIcon={<SendIcon />}
            disabled={busy}
            onClick={() => run(() => onRequest(skill, message.trim()))}
          >
            Coach um Bestätigung bitten
          </Button>
        )}
        {state === 'requested' && openRequest && (
          <Button
            variant="outlined"
            color="warning"
            startIcon={<UndoIcon />}
            disabled={busy}
            onClick={() => run(() => onWithdraw(openRequest))}
          >
            Anfrage zurückziehen
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
