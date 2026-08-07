import { createTheme, alpha } from '@mui/material/styles';

export const skillColors = {
  locked: '#6b7280',
  available: '#38bdf8',
  requested: '#fbbf24',
  done: '#34d399',
} as const;

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#7c4dff' },
    secondary: { main: '#38bdf8' },
    success: { main: skillColors.done },
    warning: { main: skillColors.requested },
    background: { default: '#0b0f1a', paper: '#131a2a' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    h1: { fontWeight: 800, letterSpacing: '-0.02em' },
    h2: { fontWeight: 800, letterSpacing: '-0.02em' },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundImage:
            'radial-gradient(1200px 600px at 15% -10%, rgba(124,77,255,0.22), transparent 60%),' +
            'radial-gradient(900px 500px at 95% 0%, rgba(56,189,248,0.16), transparent 55%)',
          backgroundAttachment: 'fixed',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: ({ theme: t }) => ({
          border: `1px solid ${alpha('#ffffff', 0.08)}`,
          backgroundColor: alpha(t.palette.background.paper, 0.85),
          backdropFilter: 'blur(6px)',
        }),
      },
    },
  },
});
