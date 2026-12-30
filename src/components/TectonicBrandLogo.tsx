import { TectonicLogoMark } from './TectonicLogoMark';

interface TectonicBrandLogoProps {
  variant?: 'header' | 'footer' | 'compact';
  showTagline?: boolean;
  inverted?: boolean;
}

const HEIGHTS = { header: 26, footer: 38, compact: 27 } as const;

/**
 * Official TECTONIC capsule logo (vector SVG, traced from supplied artwork).
 * inverted = white capsule for dark surfaces; default = black capsule for light.
 */
export function TectonicBrandLogo({
  variant = 'header',
  inverted = false,
}: TectonicBrandLogoProps) {
  return <TectonicLogoMark inverted={inverted} height={HEIGHTS[variant]} />;
}
