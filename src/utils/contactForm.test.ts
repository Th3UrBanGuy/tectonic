import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildMailtoDispatchHref,
  CONTACT_HQ,
  hasContactErrors,
  validateContactForm,
} from './contactForm.ts';

test('validateContactForm rejects empty or malformed fields with clear messages', () => {
  const errors = validateContactForm({
    name: 'A',
    email: 'invalid-email',
    phone: 'abc',
    wing: 'CODEX',
    scope: 'SaaS & Cloud Architecture',
    message: 'Hi',
  });

  assert.equal(hasContactErrors(errors), true);
  assert.ok(errors.name);
  assert.ok(errors.email);
  assert.ok(errors.phone);
  assert.ok(errors.message);
});

test('validateContactForm accepts valid input with optional blank phone', () => {
  const errors = validateContactForm({
    name: 'Alahi Osama',
    email: 'osama@example.com',
    phone: '',
    wing: 'Robo Avengers',
    scope: 'Autonomous Drones & IoT',
    message: 'Looking to build an autonomous telemetry drone controller.',
  });

  assert.equal(hasContactErrors(errors), false);
});

test('CONTACT_HQ holds requested Chattogram coordinates, email, phone, and WhatsApp link', () => {
  assert.equal(CONTACT_HQ.city, 'Chattogram, Bangladesh');
  assert.equal(CONTACT_HQ.coordinates, 'Lat: 22.3569° N, 91.7832° E');
  assert.equal(CONTACT_HQ.email, 'support@tect0nic.com');
  assert.equal(CONTACT_HQ.phone, '+8801624124830');
  assert.ok(CONTACT_HQ.whatsappHref.includes('8801624124830'));
});

test('buildMailtoDispatchHref encodes target wing and reference ID for support@tect0nic.com', () => {
  const href = buildMailtoDispatchHref(
    {
      name: 'Kazi Ullah',
      email: 'kazi@example.com',
      phone: '+8801624124830',
      wing: 'CODEX',
      scope: 'Custom ERP Solutions',
      message: 'We need an ERP migration to AWS and Docker.',
    },
    'TEC-2026-01',
  );

  assert.ok(href.startsWith('mailto:support@tect0nic.com?'));
  assert.ok(href.includes('TEC-2026-01'));
  assert.ok(href.includes('CODEX'));
});
