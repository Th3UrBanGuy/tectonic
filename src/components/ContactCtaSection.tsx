import { ArrowUpRight, Mail, MessageSquare, Phone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useSiteData } from '../context/SiteDataContext';

/**
 * Bottom-of-homepage black CTA panel (OwnDev-inspired, Tectonic style).
 * Admin module: Homepage Sections → "Contact CTA (bottom panel)" on/off + reorder.
 */
export function ContactCtaSection({ onNavigateContact }: { onNavigateContact: () => void }) {
  const { contact } = useSiteData();
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="contact-cta-heading" className="px-3 pb-10 pt-4 sm:px-6 sm:pb-14">
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[36px] bg-[#0B0D10] px-6 py-12 text-center text-white shadow-[0_30px_70px_rgba(0,0,0,0.25)] sm:rounded-[48px] sm:px-12 sm:py-16"
      >
        <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[560px] -translate-x-1/2 rounded-full bg-[#35c4b5]/15 blur-3xl" />
        <p className="relative font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
          {contact.city}
        </p>
        <h2 id="contact-cta-heading" className="relative mx-auto mt-4 max-w-2xl text-[clamp(30px,5.5vw,56px)] font-extrabold leading-[1.05] tracking-tight">
          Have a project in mind?
        </h2>
        <p className="relative mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-white/65 sm:text-base">
          Software, AI, robotics or IT support — tell us what you are building.
          We reply from Chattogram, fast.
        </p>
        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={onNavigateContact}
            className="inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-black transition-transform hover:scale-[1.03] active:scale-[0.98]">
            Get in Touch <ArrowUpRight className="h-4 w-4" aria-hidden />
          </button>
          <a href={`tel:${contact.phoneDial}`}
            className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10">
            <Phone className="h-4 w-4" aria-hidden /> Call Us
          </a>
          <a href={contact.whatsappHref} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:border-[#34D399] hover:bg-white/10">
            <MessageSquare className="h-4 w-4" aria-hidden /> WhatsApp
          </a>
          <a href={`mailto:${contact.email}`}
            className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10">
            <Mail className="h-4 w-4" aria-hidden /> {contact.email}
          </a>
        </div>
      </motion.div>
    </section>
  );
}
