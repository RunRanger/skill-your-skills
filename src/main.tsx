import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import './i18n';
import App from './App';
import { theme } from './theme';
import { AuthProvider } from './auth/AuthProvider';
import { BackendProvider } from './data/BackendProvider';
import { CelebrationProvider } from './celebration/CelebrationProvider';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <BackendProvider>
            <CelebrationProvider>
              <App />
            </CelebrationProvider>
          </BackendProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);

