import type { ComponentType } from 'react';
import { useSiteData } from '../context/SiteDataContext';
import type { HeroBackgroundVariant } from '../types/siteContent';
import type { WordBounds } from '../utils/halftoneEngine';
import { TechStackSpiral } from './TechStackSpiral';
import { SunriseBackground, WinterSnowBackground } from './HeroBackgroundVariants';

export interface HeroBackgroundProps {
  bounds: WordBounds | null;
  stageWidth: number;
  stageHeight: number;
  propositionTop: number;
}

/**
 * Modular hero background registry.
 *
 * To add a new background animation later:
 *   1. Add its id to HeroBackgroundVariant (src/types/siteContent.ts) and
 *      an option entry to HERO_BACKGROUND_VARIANTS (src/data/siteContentData.ts)
 *      — the admin panel dropdown and the server allow-list read that list.
 *   2. Register the component here. Nothing else in the hero changes.
 * The admin panel's ON/OFF switch and variant choice come from site data
 * (Admin → Navbar, Tiles & Script → Hero Background Animation).
 */
const HERO_BACKGROUND_COMPONENTS: Partial<
  Record<HeroBackgroundVariant, ComponentType<HeroBackgroundProps>>
> = {
  'tech-spiral': TechStackSpiral,
  'winter-snow': WinterSnowBackground,
  sunrise: SunriseBackground,
  // 'none' intentionally has no component.
};

export function HeroBackground(props: HeroBackgroundProps) {
  const { heroBackground } = useSiteData();
  if (!heroBackground?.enabled) return null;
  const Variant = HERO_BACKGROUND_COMPONENTS[heroBackground.variant];
  if (!Variant) return null;
  return <Variant {...props} />;
}
