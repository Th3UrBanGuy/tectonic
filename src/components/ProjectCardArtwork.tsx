import { useEffect, useId, useState } from 'react';
import type { TectonicProject } from '../data/projectsData';

function VectorPatternSvg({ project }: { project: TectonicProject }) {
  const accent = project.artwork.accent;
  const pattern = project.artwork.vectorPattern || 'wave';

  switch (pattern) {
    case 'wave':
      return (
        <g stroke={accent} strokeWidth="1.6" fill="none">
          <path d="M18 165 C 55 120, 85 205, 118 145 C 148 92, 175 182, 205 130" />
          <path d="M18 190 C 60 150, 92 220, 128 168 C 156 125, 180 198, 205 154" opacity="0.55" />
          <circle cx="118" cy="145" r="4" fill={accent} />
          <circle cx="170" cy="140" r="3" fill="#ffffff" />
        </g>
      );
    case 'radar':
      return (
        <g stroke={accent} strokeWidth="1.5" fill="none">
          <circle cx="110" cy="138" r="64" opacity="0.28" />
          <circle cx="110" cy="138" r="40" opacity="0.65" />
          <polygon points="110,88 150,138 110,188 70,138" stroke="#ffffff" strokeWidth="1.3" opacity="0.8" />
          <circle cx="110" cy="138" r="4.5" fill={accent} />
        </g>
      );
    case 'strata':
      return (
        <g stroke={accent} strokeWidth="1.5" fill="none">
          <line x1="20" y1="95" x2="200" y2="75" opacity="0.35" />
          <line x1="20" y1="125" x2="200" y2="105" opacity="0.6" />
          <line x1="20" y1="155" x2="200" y2="135" opacity="0.9" />
          <line x1="20" y1="185" x2="200" y2="165" stroke="#ffffff" opacity="0.5" />
          <circle cx="145" cy="141" r="4" fill={accent} />
        </g>
      );
    case 'helix':
      return (
        <g stroke={accent} strokeWidth="1.5" fill="none">
          <path d="M68 52 C 155 95, 65 180, 152 228" />
          <path d="M152 52 C 65 95, 155 180, 68 228" stroke="#ffffff" opacity="0.6" />
          <line x1="86" y1="92" x2="134" y2="92" opacity="0.45" />
          <line x1="86" y1="140" x2="134" y2="140" opacity="0.7" />
          <line x1="86" y1="188" x2="134" y2="188" opacity="0.45" />
        </g>
      );
    case 'prism':
      return (
        <g stroke={accent} strokeWidth="1.5" fill="none">
          <polygon points="110,64 176,176 44,176" opacity="0.75" />
          <polygon points="110,92 152,164 68,164" stroke="#ffffff" opacity="0.6" />
          <line x1="110" y1="64" x2="110" y2="176" opacity="0.35" />
        </g>
      );
    case 'orbit':
      return (
        <g stroke={accent} strokeWidth="1.5" fill="none">
          <ellipse cx="110" cy="140" rx="74" ry="30" transform="rotate(-24 110 140)" opacity="0.7" />
          <ellipse cx="110" cy="140" rx="74" ry="30" transform="rotate(24 110 140)" stroke="#ffffff" opacity="0.45" />
          <circle cx="168" cy="116" r="4" fill={accent} />
        </g>
      );
    case 'grid':
      return (
        <g stroke={accent} strokeWidth="1.2" fill="none">
          <rect x="44" y="74" width="132" height="132" rx="8" opacity="0.35" />
          <line x1="88" y1="74" x2="88" y2="206" opacity="0.3" />
          <line x1="132" y1="74" x2="132" y2="206" opacity="0.3" />
          <line x1="44" y1="118" x2="176" y2="118" opacity="0.3" />
          <line x1="44" y1="162" x2="176" y2="162" opacity="0.3" />
          <path d="M66 184 L 66 140 L 110 140 L 110 96 L 154 96" stroke="#ffffff" strokeWidth="2" opacity="0.85" />
          <circle cx="154" cy="96" r="4.5" fill={accent} />
        </g>
      );
    case 'pulse':
      return (
        <g stroke={accent} strokeWidth="1.6" fill="none">
          <circle cx="110" cy="140" r="24" opacity="0.9" />
          <circle cx="110" cy="140" r="48" opacity="0.55" />
          <circle cx="110" cy="140" r="74" opacity="0.28" />
          <path d="M24 140 H 78 L 94 108 L 112 172 L 128 124 L 142 140 H 196" stroke="#ffffff" opacity="0.7" />
        </g>
      );
    case 'lattice':
      return (
        <g stroke={accent} strokeWidth="1.4" fill="none">
          <rect x="58" y="88" width="64" height="64" transform="rotate(45 90 120)" opacity="0.7" />
          <rect x="98" y="128" width="64" height="64" transform="rotate(45 130 160)" stroke="#ffffff" opacity="0.55" />
          <circle cx="110" cy="140" r="4" fill={accent} />
        </g>
      );
    case 'mesh':
      return (
        <g stroke={accent} strokeWidth="1.3" fill="none">
          <polygon points="110,68 170,104 170,174 110,210 50,174 50,104" opacity="0.65" />
          <line x1="110" y1="68" x2="110" y2="210" opacity="0.3" />
          <line x1="50" y1="104" x2="170" y2="174" opacity="0.3" />
          <line x1="170" y1="104" x2="50" y2="174" opacity="0.3" />
          <circle cx="110" cy="139" r="4.5" fill="#ffffff" />
        </g>
      );
    case 'beacon':
      return (
        <g stroke={accent} strokeWidth="1.5" fill="none">
          <path d="M52 192 C 75 152, 145 152, 168 192" opacity="0.7" />
          <path d="M36 168 C 72 114, 148 114, 184 168" opacity="0.45" />
          <path d="M72 112 A 42 42 0 0 1 148 112" stroke="#ffffff" opacity="0.8" />
          <circle cx="110" cy="126" r="5" fill={accent} />
        </g>
      );
  }
}

export function ProjectCardArtwork({
  project,
  className = '',
  compact = false,
}: {
  project: TectonicProject;
  className?: string;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const gradientId = useId();

  useEffect(() => {
    setImgFailed(false);
  }, [project.artwork.src]);

  if (project.artwork.kind === 'photo' && project.artwork.src && !imgFailed) {
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ background: project.artwork.bgGradient }}
      >
        {/* Blurred fill behind, full image contain on top: no crop ever (owner 2026-12-31) */}
        <img
          src={project.artwork.src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full scale-110 object-cover object-center opacity-45 blur-xl saturate-150"
        />
        <img
          src={project.artwork.src}
          alt={project.artwork.alt}
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="relative h-full w-full object-contain object-center p-1.5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/60"
        />
      </div>
    );
  }

  const accent = project.artwork.accent;
  const label = project.artwork.glyphLabel || project.index;

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden ${className}`}
      style={{ background: project.artwork.bgGradient }}
    >
      <svg
        viewBox="0 0 220 280"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradientId} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="220" height="280" fill={`url(#${gradientId})`} />
        <VectorPatternSvg project={project} />
      </svg>

      <div className="relative z-10 flex h-full items-center justify-center">
        <div
          className={`font-['Michroma',sans-serif] tracking-[0.06em] text-white/95 [-webkit-text-stroke:0.6px_currentColor] [paint-order:stroke_fill] ${
            compact ? 'text-lg' : 'text-3xl sm:text-4xl'
          }`}
        >
          {label}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/50"
      />
    </div>
  );
}
