import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useBackend } from '../../data/backendContext';
import type { Team } from '../../domain/types';
import { ACCENT_COLORS, TEAM_EMOJIS } from './teamMeta';

interface TeamDialogProps {
  open: boolean;
  /** `null` = neues Team anlegen, sonst bearbeiten. */
  team: Team | null;
  onClose: () => void;
}

export function TeamDialog({ open, team, onClose }: TeamDialogProps) {
  const { backend, reload } = useBackend();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState(TEAM_EMOJIS[0]);
  const [accentColor, setAccentColor] = useState(ACCENT_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Beim Oeffnen die Felder fuellen: das Formular dient beiden Faellen.
  useEffect(() => {
    if (!open) return;
    setName(team?.name ?? '');
    setDescription(team?.description ?? '');
    setEmoji(team?.emoji || TEAM_EMOJIS[0]);
    setAccentColor(team?.accentColor || ACCENT_COLORS[0]);
    setError(null);
  }, [open, team]);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Ohne Namen taucht das Team in der Übersicht nicht auf.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const input = { name: trimmed, description: description.trim(), emoji, accentColor };
      if (team) await backend.updateTeam(team.id, input);
      else await backend.createTeam(input);
      reload();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Speichern fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{team ? 'Team bearbeiten' : 'Neues Team'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
            autoFocus
            required
          />
          <TextField
            label="Beschreibung"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            helperText="Zum Beispiel die Trainingszeiten — steht auf der Teamkachel."
            fullWidth
          />

          <Box>
            <Typography variant="caption" color="text.secondary">
              Symbol
            </Typography>
            <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {TEAM_EMOJIS.map((item) => (
                <IconButton
                  key={item}
                  onClick={() => setEmoji(item)}
                  sx={{
                    border: emoji === item ? '2px solid' : '2px solid transparent',
                    borderColor: 'primary.main',
                  }}
                >
                  <Box sx={{ fontSize: 20 }}>{item}</Box>
                </IconButton>
              ))}
            </Stack>
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary">
              Akzentfarbe
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
              {ACCENT_COLORS.map((color) => (
                <Box
                  key={color}
                  onClick={() => setAccentColor(color)}
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: color,
                    cursor: 'pointer',
                    border: accentColor === color ? '3px solid #fff' : '3px solid transparent',
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Abbrechen</Button>
        <Button variant="contained" onClick={save} disabled={busy}>
          {team ? 'Speichern' : 'Anlegen'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
