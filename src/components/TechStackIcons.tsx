import type { TechStackId } from '../data/techStackData';

export function TechStackIcon({ id }: { id: TechStackId }) {
  switch (id) {
    case 'php':
      return (
        <svg viewBox="0 0 40 24" className="h-5 w-8" aria-hidden="true">
          <ellipse cx="20" cy="12" rx="18.5" ry="10.5" fill="#777BB4" stroke="#B0B3D6" strokeWidth="1.2" />
          <text
            x="20"
            y="15.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontSize="10.5"
            fontStyle="italic"
          >
            php
          </text>
        </svg>
      );

    case 'nodejs':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <polygon
            points="16,2 28,9 28,23 16,30 4,23 4,9"
            fill="none"
            stroke="#5FA04E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M16 9.5v13m0-13l6 3.4m-6 9.6l-6-3.4"
            fill="none"
            stroke="#5FA04E"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'nextjs':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <circle cx="16" cy="16" r="13" fill="#000000" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          <path
            d="M11.5 21.5V11.2l11.2 13.8M20.5 11.2v6.4"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'python':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <path
            d="M15.8 4c-4.5 0-4.2 1.9-4.2 1.9v2.1h4.3v.7H9.8S6.5 8.3 6.5 13.2s2.9 4.7 2.9 4.7h1.7v-2.3s-.1-2.9 2.9-2.9h4.9s2.7 0 2.7-2.6V6.6S22 4 15.8 4zm-2.4 1.6a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z"
            fill="#3776AB"
          />
          <path
            d="M16.2 28c4.5 0 4.2-1.9 4.2-1.9V24h-4.3v-.7h6.1s3.3.4 3.3-4.5-2.9-4.7-2.9-4.7h-1.7v2.3s.1 2.9-2.9 2.9h-4.9s-2.7 0-2.7 2.6v3.5S10 28 16.2 28zm2.4-1.6a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8z"
            fill="#FFD43B"
          />
        </svg>
      );

    case 'typescript':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <rect x="4" y="4" width="24" height="24" rx="4" fill="#3178C6" />
          <text
            x="25.2"
            y="24.5"
            textAnchor="end"
            fill="#FFFFFF"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="800"
            fontSize="12"
          >
            TS
          </text>
        </svg>
      );

    case 'go':
      return (
        <svg viewBox="0 0 40 24" className="h-5 w-8" aria-hidden="true">
          <path
            d="M4 9.5h7M2.5 13h6M5.5 16.5h5"
            stroke="#00ADD8"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <text
            x="25"
            y="16.5"
            textAnchor="middle"
            fill="#00ADD8"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="900"
            fontSize="13.5"
            fontStyle="italic"
          >
            GO
          </text>
        </svg>
      );

    case 'react':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <circle cx="16" cy="16" r="2.5" fill="#61DAFB" />
          <ellipse cx="16" cy="16" rx="12" ry="4.6" fill="none" stroke="#61DAFB" strokeWidth="1.5" />
          <ellipse
            cx="16"
            cy="16"
            rx="12"
            ry="4.6"
            fill="none"
            stroke="#61DAFB"
            strokeWidth="1.5"
            transform="rotate(60 16 16)"
          />
          <ellipse
            cx="16"
            cy="16"
            rx="12"
            ry="4.6"
            fill="none"
            stroke="#61DAFB"
            strokeWidth="1.5"
            transform="rotate(120 16 16)"
          />
        </svg>
      );

    case 'rust':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <circle cx="16" cy="16" r="10.5" fill="none" stroke="#DE5B2D" strokeWidth="2.4" strokeDasharray="3.2 2.1" />
          <text
            x="16"
            y="20"
            textAnchor="middle"
            fill="#111111"
            fontFamily="Georgia, serif"
            fontWeight="900"
            fontSize="13"
          >
            R
          </text>
        </svg>
      );

    case 'postgresql':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <path
            d="M10 10c0-3 2.7-5 6-5s6 2 6 5c0 4-1.5 6.5-1.5 11.5 0 2.5-1.2 4.5-2.5 4.5s-1.5-2-2-2-1 2-2 2-2.5-2-2.5-4.5C11.5 16.5 10 14 10 10z"
            fill="none"
            stroke="#5B8EC9"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="13.8" cy="11.5" r="1.1" fill="#5B8EC9" />
          <circle cx="18.2" cy="11.5" r="1.1" fill="#5B8EC9" />
          <path d="M16 14.5v7.5" stroke="#5B8EC9" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'docker':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <path
            d="M6 17h20c-.5 5.2-4 8.5-10 8.5S6.5 22.2 6 17z"
            fill="#2496ED"
          />
          <rect x="8.5" y="12.5" width="3.2" height="3.2" fill="#2496ED" />
          <rect x="12.6" y="12.5" width="3.2" height="3.2" fill="#2496ED" />
          <rect x="16.7" y="12.5" width="3.2" height="3.2" fill="#2496ED" />
          <rect x="12.6" y="8.5" width="3.2" height="3.2" fill="#2496ED" />
          <rect x="16.7" y="8.5" width="3.2" height="3.2" fill="#2496ED" />
        </svg>
      );

    case 'kubernetes':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <polygon
            points="16,4 26,9.8 26,22.2 16,28 6,22.2 6,9.8"
            fill="none"
            stroke="#326CE5"
            strokeWidth="2"
          />
          <circle cx="16" cy="16" r="3.6" fill="none" stroke="#326CE5" strokeWidth="1.8" />
          <path
            d="M16 7.5v4.9M16 19.6v4.9M8.8 11.8l4.1 2.4M19.1 17.8l4.1 2.4M23.2 11.8l-4.1 2.4M12.9 17.8l-4.1 2.4"
            stroke="#326CE5"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'redis':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <polygon points="16,6 27,11 16,16 5,11" fill="#DC382D" />
          <polyline
            points="5,16 16,21 27,16"
            fill="none"
            stroke="#DC382D"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polyline
            points="5,21 16,26 27,21"
            fill="none"
            stroke="#DC382D"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'graphql':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <polygon
            points="16,5 25.5,10.5 25.5,21.5 16,27 6.5,21.5 6.5,10.5"
            fill="none"
            stroke="#F0287A"
            strokeWidth="1.6"
          />
          <polygon
            points="16,6 25,21.5 7,21.5"
            fill="none"
            stroke="#F0287A"
            strokeWidth="1.6"
          />
          <circle cx="16" cy="5.5" r="1.8" fill="#F0287A" />
          <circle cx="25.2" cy="10.8" r="1.8" fill="#F0287A" />
          <circle cx="25.2" cy="21.2" r="1.8" fill="#F0287A" />
          <circle cx="16" cy="26.5" r="1.8" fill="#F0287A" />
          <circle cx="6.8" cy="21.2" r="1.8" fill="#F0287A" />
          <circle cx="6.8" cy="10.8" r="1.8" fill="#F0287A" />
        </svg>
      );

    case 'terraform':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <polygon points="7,6 13,9.5 13,16.5 7,13" fill="#7B42BC" />
          <polygon points="14.5,10.3 20.5,13.8 20.5,20.8 14.5,17.3" fill="#7B42BC" />
          <polygon points="14.5,19 20.5,22.5 20.5,27.5 14.5,24" fill="#7B42BC" />
          <polygon points="22,9.5 28,6 28,13 22,16.5" fill="#5C4EE5" />
        </svg>
      );
  }
}
