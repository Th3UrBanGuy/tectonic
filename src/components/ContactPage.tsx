import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  buildMailtoDispatchHref,
  hasContactErrors,
  INITIAL_CONTACT_VALUES,
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
  type ContactWingTarget,
} from '../utils/contactForm';
import { useSiteData } from '../context/SiteDataContext';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { FooterWordmark } from './FooterWordmark';

type HomeAnchor = '#top' | '#projects' | '#wings';

interface ContactPageProps {
  onNavigateHome: (anchor?: HomeAnchor) => void;
  onNavigateCompany: () => void;
}

const WING_SCOPES: Record<ContactWingTarget, string[]> = {
  CODEX: ['SaaS & Cloud Architecture', 'Custom ERP Solutions', 'Cloud Migration'],
  'Robo Avengers': ['Autonomous Drones & IoT', 'Industrial Automation', 'Smart Manufacturing'],
  'General Inquiry': ['Multi-Wing Partnership', 'Technical Advisory', 'Press & Events'],
};

const WING_OPTIONS: { id: ContactWingTarget; subtitle: string }[] = [
  { id: 'CODEX', subtitle: 'Software & Cloud' },
  { id: 'Robo Avengers', subtitle: 'IoT & Robotics' },
  { id: 'General Inquiry', subtitle: 'Executive Desk' },
];

export function ContactPage({ onNavigateHome, onNavigateCompany }: ContactPageProps) {
  const { contact: CONTACT_HQ } = useSiteData();
  const prefersReducedMotion = useReducedMotion();

  const [values, setValues] = useState<ContactFormValues>(INITIAL_CONTACT_VALUES);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copiedChannel, setCopiedChannel] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [mobileFormOpen, setMobileFormOpen] = useState(false);

  const triggerToast = (msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((curr) => (curr === msg ? null : curr));
    }, 2000);
  };

  const handleCopyChannel = async (label: string, value: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      }
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
    setCopiedChannel(label);
    window.setTimeout(() => {
      setCopiedChannel((curr) => (curr === label ? null : curr));
    }, 1800);
    triggerToast(`${label} copied`);
  };

  const handleSelectWing = (wing: ContactWingTarget) => {
    const scopes = WING_SCOPES[wing];
    setValues((prev) => ({
      ...prev,
      wing,
      scope: scopes[0],
    }));
  };

  const handleFieldChange = (field: keyof ContactFormValues, nextVal: string) => {
    setValues((prev) => ({ ...prev, [field]: nextVal }));
    if (errors[field as keyof ContactFormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validateContactForm(values);
    if (hasContactErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok?: boolean; referenceId?: string; error?: string };
      if (!res.ok || !json.ok || !json.referenceId) {
        setSubmitError(json.error || 'Unable to save transmission. Please try again.');
        return;
      }
      setSubmittedRef(json.referenceId);
      triggerToast(`Protocol ${json.referenceId} saved`);
    } catch {
      setSubmitError('Network error reaching server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues(INITIAL_CONTACT_VALUES);
    setErrors({});
    setSubmittedRef(null);
  };

  const scopeOptions = WING_SCOPES[values.wing];

  return (
    <div className="min-h-screen bg-[var(--tc-bg)] text-[var(--tc-ink)] transition-colors duration-300">
      <section aria-labelledby="contact-heading" className="py-8 sm:py-12 lg:py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          {/* Breadcrumb Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tc-border)] pb-4">
            <button
              type="button"
              onClick={() => onNavigateHome('#top')}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-muted)] uppercase transition-colors hover:text-[var(--tc-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Overview</span>
            </button>

            <span className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
              {CONTACT_HQ.city}
            </span>
          </div>

          {/* Masthead */}
          <div className="mt-6 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
              Get in Touch
            </p>
            <h1
              id="contact-heading"
              className="mt-1.5 font-['Michroma',sans-serif] text-[clamp(24px,3.8vw,48px)] leading-[1.1] font-normal tracking-[0.025em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.7px_currentColor] [paint-order:stroke_fill]"
            >
              Contact Us
            </h1>
            <p className="mt-2 text-[15.5px] leading-relaxed font-normal text-[var(--tc-muted)] sm:text-[17px]">
              Have a project, partnership, or question? Reach out directly or send us a message.
            </p>
          </div>

          {/* Asymmetric 12-Column Portal Layout */}
          <div className="mt-7 grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            {/* Left 5 Cols: Direct Channels & Social Links */}
            <aside className="lg:col-span-5">
              <div
                style={{ borderRadius: 'var(--tc-radius)' }}
                className="relative overflow-hidden border border-[var(--tc-border)] bg-[#14161B] p-5 text-white shadow-[0_24px_50px_rgba(0,0,0,0.16)] sm:p-7"
              >
                {/* Location */}
                <div className="relative z-10 border-b border-white/12 pb-5">
                  <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.1em] text-white/60 uppercase">
                    <MapPin className="h-3.5 w-3.5 text-[var(--tc-accent)]" aria-hidden="true" />
                    <span>Office</span>
                  </div>

                  <div className="mt-2.5 text-lg font-bold tracking-tight text-white sm:text-xl">
                    {CONTACT_HQ.city}
                  </div>
                </div>

                {/* Communication Channels */}
                <div className="relative z-10 border-b border-white/12 py-6">
                  <div className="font-mono text-[10.5px] tracking-[0.1em] text-white/60 uppercase">
                    Communication Channels
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3">
                      <a
                        href={`mailto:${CONTACT_HQ.email}`}
                        className="flex min-w-0 items-center gap-3 text-sm font-medium text-white transition-colors hover:text-[#FF7EB3]"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-[#F0287A]" aria-hidden="true" />
                        <span className="truncate font-mono text-[13px]">{CONTACT_HQ.email}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyChannel('Email address', CONTACT_HQ.email)}
                        aria-label="Copy support email address"
                        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:border-white hover:text-white"
                      >
                        {copiedChannel === 'Email address' ? (
                          <Check className="h-3.5 w-3.5 text-[#34D399]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3">
                      <a
                        href={`tel:${CONTACT_HQ.phoneDial}`}
                        className="flex min-w-0 items-center gap-3 text-sm font-medium text-white transition-colors hover:text-[#38BDF8]"
                      >
                        <Phone className="h-4 w-4 shrink-0 text-[#3A9AD9]" aria-hidden="true" />
                        <span className="truncate font-mono text-[13px] tabular-nums">
                          {CONTACT_HQ.phone}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyChannel('Phone number', CONTACT_HQ.phone)}
                        aria-label="Copy phone number"
                        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:border-white hover:text-white"
                      >
                        {copiedChannel === 'Phone number' ? (
                          <Check className="h-3.5 w-3.5 text-[#34D399]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Connect with Us */}
                <div className="relative z-10 pt-6">
                  <div className="font-mono text-[10.5px] tracking-[0.1em] text-white/60 uppercase">
                    Connect with Us
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    <a
                      href={CONTACT_HQ.facebookHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#38BDF8] hover:bg-white/[0.08]"
                    >
                      <span>Facebook</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/60" aria-hidden="true" />
                    </a>

                    <a
                      href={CONTACT_HQ.linkedinHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#3A9AD9] hover:bg-white/[0.08]"
                    >
                      <span>LinkedIn</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/60" aria-hidden="true" />
                    </a>

                    <a
                      href={CONTACT_HQ.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#34D399] hover:bg-white/[0.08]"
                    >
                      <span>WhatsApp</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/60" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right 7 Cols: Contact Form (collapsible button on mobile, always open on desktop) */}
            <div className="lg:col-span-7">
              {!mobileFormOpen && !submittedRef && (
                <div
                  style={{ borderRadius: 'var(--tc-radius)' }}
                  className="border border-[var(--tc-border)] bg-[var(--tc-surface)] p-5 shadow-[0_14px_30px_rgba(0,0,0,0.05)] lg:hidden"
                >
                  <p className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[var(--tc-accent-text)] uppercase">
                    Send a Message
                  </p>
                  <h2 className="mt-1.5 text-lg font-bold text-[var(--tc-ink)]">
                    Need to contact us directly?
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--tc-muted)]">
                    Tap the button below to open the contact form and send your inquiry to our team.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMobileFormOpen(true)}
                    className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--tc-ink)] px-5 py-2.5 text-xs font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>Open Contact Form</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div
                style={{ borderRadius: 'var(--tc-radius)' }}
                className={`${
                  mobileFormOpen || submittedRef ? 'block' : 'hidden lg:block'
                } border border-[var(--tc-border)] bg-[var(--tc-surface)] p-5 shadow-[0_18px_40px_rgba(0,0,0,0.06)] transition-colors duration-300 sm:p-8`}
              >
                {mobileFormOpen && !submittedRef && (
                  <div className="mb-4 flex items-center justify-between border-b border-[var(--tc-border)] pb-3 lg:hidden">
                    <span className="font-mono text-[11px] font-semibold text-[var(--tc-ink)] uppercase">
                      Contact Form
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileFormOpen(false)}
                      className="cursor-pointer font-mono text-[11px] font-semibold text-[var(--tc-muted)] hover:text-[var(--tc-ink)]"
                    >
                      Close ✕
                    </button>
                  </div>
                )}
                <AnimatePresence mode="wait">
                  {submittedRef ? (
                    <motion.div
                      key="protocol-confirmed"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.25 }}
                      role="status"
                      aria-live="polite"
                      className="py-4"
                    >
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--tc-ink)] text-[var(--tc-bg)]">
                        <Check className="h-5 w-5 text-[var(--tc-accent)]" aria-hidden="true" />
                      </div>

                      <div className="mt-4 font-mono text-[11px] font-semibold tracking-[0.08em] text-[var(--tc-accent-text)] uppercase tabular-nums">
                        Message Saved · Ref {submittedRef}
                      </div>

                      <h2 className="mt-1.5 font-['Michroma',sans-serif] text-[22px] leading-[1.1] font-normal tracking-[0.025em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.6px_currentColor] [paint-order:stroke_fill] sm:text-[26px]">
                        Ready to Send
                      </h2>

                      <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--tc-muted)]">
                        Thank you, <strong className="font-semibold text-[var(--tc-ink)]">{values.name}</strong>. Your inquiry has been routed for <strong className="font-semibold text-[var(--tc-ink)]">{values.wing}</strong> ({values.scope}). Choose an instant dispatch option below or send directly via email.
                      </p>

                      <div className="mt-6 space-y-1.5 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-4 font-mono text-xs text-[var(--tc-ink)]">
                        <div>
                          <span className="text-[var(--tc-muted)]">WING:</span> {values.wing}
                        </div>
                        <div>
                          <span className="text-[var(--tc-muted)]">SCOPE:</span> {values.scope}
                        </div>
                        <div>
                          <span className="text-[var(--tc-muted)]">REPLY TO:</span> {values.email}
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <a
                          href={buildMailtoDispatchHref(values, submittedRef)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--tc-ink)] px-6 py-2.5 text-xs font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white whitespace-nowrap"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Send via Email App</span>
                        </a>

                        <a
                          href={`${CONTACT_HQ.whatsappHref}?text=${encodeURIComponent(
                            `[${submittedRef}] Hi Tect0nic (${values.wing} — ${values.scope}), ${values.message.trim()}`,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-5 py-2.5 text-xs font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)] whitespace-nowrap"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Continue on WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          onClick={handleReset}
                          className="inline-flex min-h-[44px] cursor-pointer items-center px-3 font-mono text-[11px] font-semibold text-[var(--tc-muted)] underline-offset-4 hover:text-[var(--tc-ink)] hover:underline"
                        >
                          New Message
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="protocol-form"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-6"
                    >
                      {/* Step 01: Target Wing */}
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[var(--tc-accent-text)] uppercase">
                            01 · Select Target Wing
                          </span>
                          <span className="font-mono text-[10px] text-[var(--tc-muted)] uppercase">
                            Guided Routing
                          </span>
                        </div>

                        <div
                          role="radiogroup"
                          aria-label="Target wing"
                          className="mt-2.5 grid gap-2 sm:grid-cols-3"
                        >
                          {WING_OPTIONS.map((option) => {
                            const isSelected = values.wing === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() => handleSelectWing(option.id)}
                                className={`flex min-h-[54px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)] ${
                                  isSelected
                                    ? 'border-[var(--tc-ink)] bg-[var(--tc-ink)] text-[var(--tc-bg)]'
                                    : 'border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)] hover:border-[var(--tc-ink)]/50'
                                }`}
                              >
                                <span className="text-xs font-bold">{option.id}</span>
                                <span
                                  className={`font-mono text-[10px] ${
                                    isSelected ? 'opacity-75' : 'text-[var(--tc-muted)]'
                                  }`}
                                >
                                  {option.subtitle}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Step 02: Scope Selection */}
                      <div>
                        <div className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[var(--tc-muted)] uppercase">
                          02 · Focus Protocol
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {scopeOptions.map((scope) => {
                            const isSelected = values.scope === scope;
                            return (
                              <button
                                key={scope}
                                type="button"
                                onClick={() => handleFieldChange('scope', scope)}
                                style={
                                  isSelected
                                    ? {
                                        backgroundColor: 'var(--tc-accent)',
                                        borderColor: 'var(--tc-accent)',
                                      }
                                    : undefined
                                }
                                className={`min-h-[38px] cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)] ${
                                  isSelected
                                    ? 'text-white'
                                    : 'border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)] hover:border-[var(--tc-ink)]/50'
                                }`}
                              >
                                {scope}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Step 03: Contact Coordinates */}
                      <div className="space-y-4 border-t border-[var(--tc-border)] pt-5">
                        <div className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[var(--tc-muted)] uppercase">
                          03 · Your Coordinates
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="contact-name"
                              className="block text-xs font-semibold text-[var(--tc-ink)]"
                            >
                              Full Name <span className="text-[var(--tc-accent-text)]">*</span>
                            </label>
                            <input
                              id="contact-name"
                              name="name"
                              type="text"
                              autoComplete="name"
                              placeholder="Alahi Majnur Osama"
                              value={values.name}
                              onChange={(e) => handleFieldChange('name', e.target.value)}
                              aria-invalid={Boolean(errors.name)}
                              className={`mt-1.5 w-full rounded-xl border bg-[var(--tc-card)] px-3.5 py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-muted)]/70 focus:outline-2 focus:outline-offset-0 focus:outline-[var(--tc-ink)] ${
                                errors.name ? 'border-[var(--tc-accent)]' : 'border-[var(--tc-border)]'
                              }`}
                            />
                            {errors.name && (
                              <p className="mt-1 text-[11.5px] font-medium text-[var(--tc-accent-text)]">
                                {errors.name}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="contact-email"
                              className="block text-xs font-semibold text-[var(--tc-ink)]"
                            >
                              Email Address <span className="text-[var(--tc-accent-text)]">*</span>
                            </label>
                            <input
                              id="contact-email"
                              name="email"
                              type="email"
                              autoComplete="email"
                              placeholder="you@company.com"
                              value={values.email}
                              onChange={(e) => handleFieldChange('email', e.target.value)}
                              aria-invalid={Boolean(errors.email)}
                              className={`mt-1.5 w-full rounded-xl border bg-[var(--tc-card)] px-3.5 py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-muted)]/70 focus:outline-2 focus:outline-offset-0 focus:outline-[var(--tc-ink)] ${
                                errors.email ? 'border-[var(--tc-accent)]' : 'border-[var(--tc-border)]'
                              }`}
                            />
                            {errors.email && (
                              <p className="mt-1 text-[11.5px] font-medium text-[var(--tc-accent-text)]">
                                {errors.email}
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="contact-phone"
                            className="block text-xs font-semibold text-[var(--tc-ink)]"
                          >
                            Phone / WhatsApp <span className="font-normal text-[var(--tc-muted)]">(optional)</span>
                          </label>
                          <input
                            id="contact-phone"
                            name="phone"
                            type="tel"
                            autoComplete="tel"
                            placeholder="+8801624124830"
                            value={values.phone}
                            onChange={(e) => handleFieldChange('phone', e.target.value)}
                            aria-invalid={Boolean(errors.phone)}
                            className={`mt-1.5 w-full rounded-xl border bg-[var(--tc-card)] px-3.5 py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-muted)]/70 focus:outline-2 focus:outline-offset-0 focus:outline-[var(--tc-ink)] ${
                              errors.phone ? 'border-[var(--tc-accent)]' : 'border-[var(--tc-border)]'
                            }`}
                          />
                          {errors.phone && (
                            <p className="mt-1 text-[11.5px] font-medium text-[var(--tc-accent-text)]">
                              {errors.phone}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="contact-message"
                            className="block text-xs font-semibold text-[var(--tc-ink)]"
                          >
                            Project Brief <span className="text-[var(--tc-accent-text)]">*</span>
                          </label>
                          <textarea
                            id="contact-message"
                            name="message"
                            rows={4}
                            placeholder="Tell us about your system architecture, timeline, or robotics milestone..."
                            value={values.message}
                            onChange={(e) => handleFieldChange('message', e.target.value)}
                            aria-invalid={Boolean(errors.message)}
                            className={`mt-1.5 w-full resize-y rounded-xl border bg-[var(--tc-card)] px-3.5 py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-muted)]/70 focus:outline-2 focus:outline-offset-0 focus:outline-[var(--tc-ink)] ${
                              errors.message ? 'border-[var(--tc-accent)]' : 'border-[var(--tc-border)]'
                            }`}
                          />
                          {errors.message && (
                            <p className="mt-1 text-[11.5px] font-medium text-[var(--tc-accent-text)]">
                              {errors.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-stretch justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--tc-muted)]">
                          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Routed directly to {CONTACT_HQ.email}</span>
                        </span>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--tc-ink)] px-7 py-2.5 text-xs font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{submitting ? 'Transmitting...' : 'Initialize Protocol'}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      {submitError && (
                        <p role="alert" className="text-xs font-medium text-[var(--tc-accent-text)]">
                          {submitError}
                        </p>
                      )}
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Minimal Footer */}
        <footer className="mx-auto mt-20 max-w-[1200px] border-t border-[var(--tc-border)] px-4 pt-8 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 text-xs text-[var(--tc-muted)] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <TectonicBrandLogo variant="footer" />
              <span aria-hidden="true" className="opacity-35">
                ·
              </span>
              <span>{CONTACT_HQ.city}</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] sm:gap-5">
              <button
                type="button"
                onClick={() => onNavigateHome('#top')}
                className="cursor-pointer hover:text-[var(--tc-ink)]"
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('#projects')}
                className="cursor-pointer hover:text-[var(--tc-ink)]"
              >
                Projects
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('#wings')}
                className="cursor-pointer hover:text-[var(--tc-ink)]"
              >
                Wings
              </button>
              <button
                type="button"
                onClick={onNavigateCompany}
                className="cursor-pointer hover:text-[var(--tc-ink)]"
              >
                Company
              </button>
              <span className="font-semibold text-[var(--tc-ink)]">Contact</span>
              <span className="whitespace-nowrap opacity-70">© 2026</span>
            </div>
          </div>
          <FooterWordmark />
      </footer>
      </section>

      {/* Bottom Toast Confirmation */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-6 right-6 z-[60] rounded-full bg-[#111111] px-4 py-2 text-xs font-medium text-white shadow-xl transition-all duration-300 ${
          toastText ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        {toastText}
      </div>
    </div>
  );
}
