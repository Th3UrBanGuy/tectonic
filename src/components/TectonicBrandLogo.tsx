interface TectonicBrandLogoProps {
  variant?: 'header' | 'footer' | 'compact';
  showTagline?: boolean;
  inverted?: boolean;
}

/**
 * TECTONIC capsule wordmark & "FOUNDATION OF FUTURE" tagline
 * using exact Michroma extended geometric proportions.
 */
export function TectonicBrandLogo({
  variant = 'header',
  showTagline = true,
  inverted = false,
}: TectonicBrandLogoProps) {
  const frameClass =
    variant === 'footer'
      ? 'tectonic-logo-frame tectonic-logo-frame--footer'
      : variant === 'compact'
        ? 'tectonic-logo-frame tectonic-logo-frame--compact'
        : 'tectonic-logo-frame';

  return (
    <span
      className={`${frameClass} notranslate`}
      translate="no"
      role="img"
      aria-label={showTagline ? 'TECTONIC — Foundation of Future' : 'TECTONIC'}
    >
      <span className={`tectonic-logo ${inverted ? 'tectonic-logo--inverted' : ''}`}>
        <span className="tectonic-pill">
          <span className="tectonic-wordmark">TECTONIC</span>
        </span>
        {showTagline && <span className="tectonic-tagline">FOUNDATION OF FUTURE</span>}
      </span>
    </span>
  );
}
