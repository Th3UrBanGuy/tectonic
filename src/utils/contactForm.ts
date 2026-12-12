export type ContactWingTarget = 'CODEX' | 'Robo Avengers' | 'General Inquiry';

export interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  wing: ContactWingTarget;
  scope: string;
  message: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export const CONTACT_HQ = {
  city: 'Chattogram, Bangladesh',
  coordinates: 'Lat: 22.3569° N, 91.7832° E',
  email: 'support@tect0nic.com',
  phone: '+8801624124830',
  phoneDial: '+8801624124830',
  whatsappHref: 'https://wa.me/8801624124830',
  facebookHref: 'https://www.facebook.com/tectonic.official',
  linkedinHref: 'https://www.linkedin.com/company/tect0nic',
};

export const INITIAL_CONTACT_VALUES: ContactFormValues = {
  name: '',
  email: '',
  phone: '',
  wing: 'CODEX',
  scope: 'SaaS & Cloud Architecture',
  message: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[+\d][\d\s()-]{6,19}$/;

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};

  const trimmedName = values.name.trim();
  if (trimmedName.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }

  const trimmedEmail = values.email.trim();
  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address.';
  }

  const trimmedPhone = values.phone.trim();
  if (trimmedPhone.length > 0 && !PHONE_PATTERN.test(trimmedPhone)) {
    errors.phone = 'Enter a valid phone or WhatsApp number (e.g. +8801624124830).';
  }

  const trimmedMessage = values.message.trim();
  if (trimmedMessage.length < 10) {
    errors.message = 'Share a brief summary of your project or goal (at least 10 characters).';
  }

  return errors;
}

export function hasContactErrors(errors: ContactFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function buildMailtoDispatchHref(values: ContactFormValues, referenceId: string): string {
  const subject = `[${referenceId}] ${values.wing} Inquiry — ${values.scope}`;
  const body = [
    `Reference: ${referenceId}`,
    `Name: ${values.name.trim()}`,
    `Email: ${values.email.trim()}`,
    `Phone / WhatsApp: ${values.phone.trim() || 'Not provided'}`,
    `Target Wing: ${values.wing}`,
    `Scope: ${values.scope}`,
    '',
    'Brief:',
    values.message.trim(),
  ].join('\n');

  return `mailto:${CONTACT_HQ.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
