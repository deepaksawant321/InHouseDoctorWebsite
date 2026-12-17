'use client';

import { Box, useTheme, type SxProps, type Theme } from '@mui/material';
import Image from 'next/image';

// Pieces of the Doctor DoorStep logo, cut from the master artwork into public/brand/ and
// pre-sized to about 2x their largest display size, so they are served as-is (unoptimized).
// Each has a "-dark" twin (navy parts turned white) for dark backgrounds.
const ART = {
  mark: { src: 'logo-mark', w: 278, h: 120 },
  wordmark: { src: 'logo-wordmark', w: 427, h: 56 },
  full: { src: 'logo-full', w: 507, h: 260 },
} as const;

type Piece = keyof typeof ART;
type Height = number | Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number>>;

interface BrandLogoProps {
  /**
   * `horizontal` (default): house + stethoscope mark beside the "Doctor DoorStep" wordmark, for headers and sidebars.
   * `stacked`: the full logo with the tagline underneath, for roomier spots like the login card.
   * `mark`: the symbol on its own.
   */
  variant?: 'horizontal' | 'stacked' | 'mark';
  /** `auto` follows the theme mode; `light` is for light backgrounds, `dark` for dark backgrounds. */
  tone?: 'auto' | 'light' | 'dark';
  /** Height in px of the mark (horizontal/mark) or of the whole logo (stacked). Accepts responsive values, e.g. `{ xs: 32, sm: 42 }`. */
  height?: Height;
  /** Load eagerly (use for the logo in the header). */
  priority?: boolean;
  sx?: SxProps<Theme>;
}

// The wrapper's font-size is the logo height, so pieces sized in em follow a responsive height.
function Art({ piece, dark, em, alt, priority }: { piece: Piece; dark: boolean; em: number; alt: string; priority?: boolean }) {
  const a = ART[piece];
  return (
    <Image
      src={`/brand/${a.src}${dark ? '-dark' : ''}.png`}
      alt={alt}
      width={a.w}
      height={a.h}
      unoptimized
      priority={priority}
      style={{ display: 'block', height: `${em}em`, width: 'auto', flexShrink: 0 }}
    />
  );
}

export function BrandLogo({ variant = 'horizontal', tone = 'auto', height = 40, priority, sx }: BrandLogoProps) {
  const theme = useTheme();
  const dark = tone === 'dark' || (tone === 'auto' && theme.palette.mode === 'dark');
  const wrap = { display: 'inline-flex', alignItems: 'center', fontSize: height, lineHeight: 1, ...sx } as SxProps<Theme>;

  if (variant === 'mark') {
    return <Box sx={wrap}><Art piece="mark" dark={dark} em={1} alt="Doctor DoorStep" priority={priority} /></Box>;
  }
  if (variant === 'stacked') {
    return <Box sx={wrap}><Art piece="full" dark={dark} em={1} alt="Doctor DoorStep — Quality care. From home." priority={priority} /></Box>;
  }
  return (
    <Box sx={{ ...wrap, gap: '0.24em' } as SxProps<Theme>}>
      <Art piece="mark" dark={dark} em={1} alt="" priority={priority} />
      <Art piece="wordmark" dark={dark} em={0.52} alt="Doctor DoorStep" priority={priority} />
    </Box>
  );
}
