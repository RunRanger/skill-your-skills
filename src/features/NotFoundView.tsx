import { Box, Stack, Typography } from '@mui/material';
import PersonOffIcon from '@mui/icons-material/PersonOff';

/**
 * Landet jemand auf der Startseite oder einer unbekannten Adresse, gibt es hier
 * nichts zu holen — insbesondere keinen Hinweis auf den Coach-Bereich.
 */
export function NotFoundView() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3 }}>
      <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
        <PersonOffIcon sx={{ fontSize: 56, color: 'text.disabled' }} />
        <Typography variant="h5" color="text.secondary">
          Kein Nutzer gefunden
        </Typography>
      </Stack>
    </Box>
  );
}
