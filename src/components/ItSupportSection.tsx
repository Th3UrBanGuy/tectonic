import { ArrowUpRight, LifeBuoy, MapPin } from 'lucide-react';

interface ItSupportPartner {
  id: string;
  name: string;
  shortName: string;
  location: string;
  description: string;
  highlights: string[];
  logoSrc: string;
  logoAlt: string;
  logoWidth: number;
  logoHeight: number;
  /** CSVC's mark is designed on white, so it floats on a white disc;
      Entity's wordmark is transparent and floats directly. */
  logoPlate: 'none' | 'disc';
  glow: string;
  href: string;
  linkLabel: string;
}

const IT_SUPPORT_PARTNERS: ItSupportPartner[] = [
  {
    id: 'entity-veterinary-hospital',
    name: 'Entity Veterinary Hospital',
    shortName: 'Entity',
    location: 'Chandanpura, Chawkbazar · Agrabad branch, Chattogram',
    description:
      'A well-equipped veterinary hospital for dogs and cats — diagnostics, surgery, vaccination and everyday pet care, run on one promise: feeling unconditional love.',
    highlights: ['Diagnostics & X-ray', 'Surgery & Spay/Neuter', 'Vaccination'],
    logoSrc: '/assets/clients/entity-veterinary-logo.webp',
    logoAlt: 'Entity Veterinary Hospital logo',
    logoWidth: 800,
    logoHeight: 285,
    logoPlate: 'none',
    glow: 'rgba(41, 171, 226, 0.45)',
    href: 'https://entityveterinary.com',
    linkLabel: 'entityveterinary.com',
  },
  {
    id: 'csvc',
    name: 'Chattogram Specialised Veterinary Care',
    shortName: 'CSVC',
    location: '2 No. Road, South Khulshi, Chattogram',
    description:
      "Chattogram's specialised 24/7 pet hospital — emergency and ICU care, a team of specialist doctors, digital X-ray and USG, advanced surgery, boarding and grooming under one roof.",
    highlights: ['24/7 Emergency & ICU', '12 Specialist Doctors', 'X-ray · USG · Endoscopy'],
    logoSrc: '/assets/clients/csvc-logo.webp',
    logoAlt: 'Chattogram Specialised Veterinary Care (CSVC) logo',
    logoWidth: 560,
    logoHeight: 584,
    logoPlate: 'disc',
    glow: 'rgba(13, 148, 136, 0.42)',
    href: 'https://www.facebook.com/csvcbd',
    linkLabel: 'CSVC on Facebook',
  },
];

export function ItSupportSection() {
  return (
    <section
      id="it-support"
      aria-labelledby="it-support-heading"
      className="relative scroll-mt-16 border-t border-[var(--tc-border)] bg-[var(--tc-bg)] py-16 transition-colors duration-300 sm:py-22 lg:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="max-w-xl">
          <div className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
            IT Support Partners
          </div>
          <h2
            id="it-support-heading"
            className="mt-2 font-normal text-[20px] leading-none text-[var(--tc-ink)] sm:text-[24px]"
          >
            Trusted for
            <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.4vw,52px)] leading-[1.06] font-normal tracking-[0.04em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
              IT SUPPORT
            </span>
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-[var(--tc-muted)] sm:text-[15px]">
            Beyond building products, Tectonic keeps partner organisations running —
            hands-on IT support for teams whose work cannot pause.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {IT_SUPPORT_PARTNERS.map((partner, idx) => (
            <article
              key={partner.id}
              style={{ borderRadius: 'var(--tc-radius)' }}
              className="group relative overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-surface)] shadow-[0_18px_44px_rgba(0,0,0,0.08)] transition-shadow duration-300 hover:shadow-[0_26px_60px_rgba(0,0,0,0.14)]"
            >
              {/* Floating logo stage — no box behind the mark, only a blurred glow */}
              <div className="relative flex h-56 items-center justify-center overflow-hidden sm:h-64">
                <div
                  aria-hidden="true"
                  style={{ background: partner.glow }}
                  className="absolute h-44 w-72 rounded-full opacity-70 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
                />
                <div
                  className="tc-float relative flex items-center justify-center"
                  style={{ animationDelay: `${idx * 1.4}s` }}
                >
                  {partner.logoPlate === 'disc' ? (
                    <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-full bg-white shadow-[0_22px_44px_rgba(0,0,0,0.22)] ring-1 ring-black/5 sm:h-52 sm:w-52">
                      <img
                        src={partner.logoSrc}
                        alt={partner.logoAlt}
                        width={partner.logoWidth}
                        height={partner.logoHeight}
                        loading="lazy"
                        decoding="async"
                        className="h-[92%] w-[92%] object-contain"
                      />
                    </div>
                  ) : (
                    <img
                      src={partner.logoSrc}
                      alt={partner.logoAlt}
                      width={partner.logoWidth}
                      height={partner.logoHeight}
                      loading="lazy"
                      decoding="async"
                      className="w-[min(78%,420px)] object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,0.22)]"
                    />
                  )}
                </div>
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)]/85 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--tc-ink)] uppercase backdrop-blur-md">
                  <LifeBuoy className="h-3.5 w-3.5 text-[var(--tc-accent-text)]" aria-hidden="true" />
                  IT Support by Tectonic
                </span>
              </div>

              <div className="border-t border-[var(--tc-border)] px-5 py-5 sm:px-6">
                <h3 className="font-['Archivo_Black',Impact,sans-serif] text-[19px] leading-tight font-normal tracking-[-0.01em] text-[var(--tc-ink)] sm:text-[21px]">
                  {partner.name}
                </h3>
                <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] text-[var(--tc-muted)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{partner.location}</span>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--tc-muted)] sm:text-[14px]">
                  {partner.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {partner.highlights.map((highlight) => (
                    <span
                      key={highlight}
                      className="rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[var(--tc-ink)]"
                    >
                      {highlight}
                    </span>
                  ))}
                </div>
                <a
                  href={partner.href}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-4 py-2 font-mono text-[11px] font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
                >
                  <span>Visit {partner.shortName}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">({partner.linkLabel}, opens in a new tab)</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
