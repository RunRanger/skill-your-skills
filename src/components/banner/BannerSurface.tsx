import type { ReactNode } from 'react';
import { Box, alpha, type SxProps, type Theme } from '@mui/material';
import type { Banner } from '../../domain/cosmetics';

export interface BannerSurfaceProps {
  banner: Banner;
  children?: ReactNode;
  /**
   * Dunkle Schicht zwischen Banner und Inhalt. Ohne sie wird Text auf hellen
   * Bannern (Champion, Feuerprobe) unlesbar. 0 = aus.
   */
  scrim?: number;
  sx?: SxProps<Theme>;
}

/**
 * Zeichnet ein Banner samt Deko-Ebene und Animation. Eine Komponente fuer alle
 * Stellen — Kopfzeile, Rangliste, Baukasten, Coach-Einstellungen —, damit ein
 * neues Banner nirgends vergessen wird.
 *
 * `data-banner-motion` markiert die animierten Ebenen: darueber schaltet
 * `index.css` die Bewegung ab, wenn das System sie reduziert haben will.
 */
export function BannerSurface({ banner, children, scrim = 0, sx }: BannerSurfaceProps) {
  return (
    <Box
      data-banner-motion={banner.filterAnimation ? '' : undefined}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        animation: banner.filterAnimation,
        ...sx,
      }}
    >
      <Box
        data-banner-motion={banner.backgroundAnimation ? '' : undefined}
        sx={{
          position: 'absolute',
          inset: 0,
          background: banner.background,
          backgroundSize: banner.backgroundSize,
          animation: banner.backgroundAnimation,
        }}
      />
      {banner.overlay && (
        <Box
          data-banner-motion={banner.overlayAnimation ? '' : undefined}
          sx={{
            position: 'absolute',
            inset: 0,
            background: banner.overlay,
            backgroundSize: banner.overlaySize,
            animation: banner.overlayAnimation,
          }}
        />
      )}
      {banner.accent && (
        <Box
          data-banner-motion={banner.accentAnimation ? '' : undefined}
          sx={{
            position: 'absolute',
            inset: 0,
            background: banner.accent,
            backgroundSize: banner.accentSize,
            animation: banner.accentAnimation,
          }}
        />
      )}
      {scrim > 0 && (
        <Box sx={{ position: 'absolute', inset: 0, bgcolor: alpha('#0b0f1a', scrim) }} />
      )}
      {children !== undefined && <Box sx={{ position: 'relative' }}>{children}</Box>}
    </Box>
  );
}
