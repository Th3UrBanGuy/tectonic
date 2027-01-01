import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildHubMembersFile,
  buildVerifyRedirectHtml,
  nextIdCardCode,
  verifyUrlForCode,
  type IdCardMember,
} from './idCards.ts';

test('nextIdCardCode assigns prefix + next number, no hyphen', () => {
  assert.equal(nextIdCardCode('CEO', []), 'CEO001');
  assert.equal(nextIdCardCode('CM', ['CM001', 'CM002', 'CEO001']), 'CM003');
  assert.equal(nextIdCardCode('TC', ['TC009']), 'TC010');
  // CM must not swallow CMO codes.
  assert.equal(nextIdCardCode('CM', ['CMO001']), 'CM001');
});

test('buildHubMembersFile matches hub schema', () => {
  const member: IdCardMember = {
    code: 'CMO001',
    prefix: 'CMO',
    name: 'Md. Tahmidul Alam Ahad',
    role: 'Co-Founder & CMO, Tectonic',
    secondaryTitle: 'Backend Developer · CEO, আরোহণ',
    department: 'Executive',
    bloodGroup: 'AB+',
    status: 'active',
    portfolioUrl: null,
    photoUrl: 'data:image/webp;base64,AAAA',
    issuedDate: null,
    validUntil: null,
  };
  const file = buildHubMembersFile([member], () => 'assets/photos/cmo001.webp');
  assert.equal(file.config.sample, false);
  assert.equal(file.config.officialWebsite, 'https://tect0nic.com');
  assert.deepEqual(file.members[0], {
    bloodGroup: 'AB+',
    department: 'Executive',
    id: 'CMO001',
    issuedDate: null,
    name: 'Md. Tahmidul Alam Ahad',
    photo: 'assets/photos/cmo001.webp',
    portfolioUrl: null,
    role: 'Co-Founder & CMO, Tectonic',
    secondaryTitle: 'Backend Developer · CEO, আরোহণ',
    status: 'active',
    validUntil: null,
    pdf417: 'assets/pdf417/cmo001.png',
  });
});

test('verify URL and redirect page point at the member code', () => {
  assert.equal(verifyUrlForCode('TC001'), 'https://tect0nicofficial.github.io/verify/TC001/');
  const html = buildVerifyRedirectHtml('TC001');
  assert.ok(html.includes('../?id=TC001'));
});
