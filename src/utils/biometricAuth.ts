import FingerprintJS from '@fingerprintjs/fingerprintjs';

let fpIdPromise: Promise<string> | null = null;

export async function getDeviceFingerprintId(): Promise<string> {
  if (typeof window === 'undefined') return '';
  if (!fpIdPromise) {
    fpIdPromise = FingerprintJS.load()
      .then((fp) => fp.get())
      .then((res) => res.visitorId)
      .catch(() => '');
  }
  return fpIdPromise;
}

export async function isBiometricSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false;
  try {
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Biometric Device';
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return 'Windows Hello (Fingerprint / PIN)';
  if (/iPhone|iPad/i.test(ua)) return 'iOS Face ID / Touch ID';
  if (/Macintosh/i.test(ua)) return 'macOS Touch ID';
  if (/Android/i.test(ua)) return 'Android Fingerprint';
  return 'Platform Biometric Key';
}

function base64urlToBuffer(b64url: string): ArrayBuffer {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const b64 = (b64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes.buffer;
}

function bufferToBase64url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export interface BiometricCredentialRow {
  id: number;
  device_name: string;
  fp_visitor_id: string | null;
  created_at: string;
  last_used_at: string | null;
}

export async function listRegisteredFingerprints(): Promise<BiometricCredentialRow[]> {
  const res = await fetch('/api/auth/passkey/list', { credentials: 'include' });
  const json = await res.json();
  return res.ok && json.ok ? json.credentials || [] : [];
}

export async function deleteRegisteredFingerprint(id: number): Promise<boolean> {
  const res = await fetch(`/api/auth/passkey/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  return res.ok;
}

export async function registerBiometricFingerprint(
  customDeviceName?: string,
): Promise<{ ok: boolean; credential?: BiometricCredentialRow; error?: string }> {
  const supported = await isBiometricSupported();
  if (!supported) {
    return {
      ok: false,
      error: 'Fingerprint / Biometric authentication is not supported on this device or browser.',
    };
  }

  const [fpVisitorId, optRes] = await Promise.all([
    getDeviceFingerprintId(),
    fetch('/api/auth/passkey/register-options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    }),
  ]);

  const optJson = await optRes.json();
  if (!optRes.ok || !optJson.ok || !optJson.options) {
    return { ok: false, error: optJson.error || 'Could not start fingerprint registration.' };
  }

  const opts = optJson.options as {
    challenge: string;
    rp: { name: string; id: string };
    user: { id: string; name: string; displayName: string };
    pubKeyCredParams: PublicKeyCredentialParameters[];
    timeout: number;
    attestation: AttestationConveyancePreference;
    authenticatorSelection: AuthenticatorSelectionCriteria;
    excludeCredentials?: Array<{ type: 'public-key'; id: string }>;
  };

  let credential: PublicKeyCredential | null;
  try {
    credential = (await navigator.credentials.create({
      publicKey: {
        ...opts,
        challenge: base64urlToBuffer(opts.challenge),
        user: {
          ...opts.user,
          id: base64urlToBuffer(opts.user.id),
        },
        excludeCredentials: (opts.excludeCredentials || []).map((c) => ({
          type: 'public-key',
          id: base64urlToBuffer(c.id),
        })),
      },
    })) as PublicKeyCredential | null;
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Fingerprint prompt was cancelled or timed out.'
          : err instanceof Error
            ? err.message
            : 'Fingerprint registration cancelled.',
    };
  }

  if (!credential) {
    return { ok: false, error: 'No biometric credential returned by device.' };
  }

  const response = credential.response as AuthenticatorAttestationResponse & {
    getPublicKey?: () => ArrayBuffer | null;
  };
  const spkiBuf = typeof response.getPublicKey === 'function' ? response.getPublicKey() : null;
  if (!spkiBuf) {
    return {
      ok: false,
      error: 'Your browser did not expose an SPKI public key. Please use Chrome, Edge, or Safari 16+.',
    };
  }

  const verifyRes = await fetch('/api/auth/passkey/register-verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      credentialId: bufferToBase64url(credential.rawId),
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      publicKeySpki: bufferToBase64(spkiBuf),
      fpVisitorId,
      deviceName: customDeviceName?.trim() || detectDeviceLabel(),
    }),
  });

  const verifyJson = await verifyRes.json();
  if (!verifyRes.ok || !verifyJson.ok) {
    return { ok: false, error: verifyJson.error || 'Failed to verify fingerprint.' };
  }
  return { ok: true, credential: verifyJson.credential };
}

export async function loginWithBiometricFingerprint(email?: string): Promise<{
  ok: boolean;
  user?: { id: number; email: string; name: string; role: 'admin' | 'intern' };
  error?: string;
}> {
  const supported = await isBiometricSupported();
  if (!supported) {
    return {
      ok: false,
      error: 'Fingerprint login is not supported on this device.',
    };
  }

  const fpVisitorId = await getDeviceFingerprintId();
  const optRes = await fetch('/api/auth/passkey/login-options', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email: email?.trim() || '', fpVisitorId }),
  });

  const optJson = await optRes.json();
  if (!optRes.ok || !optJson.ok || !optJson.options) {
    return { ok: false, error: optJson.error || 'No fingerprint found for this device.' };
  }

  const opts = optJson.options as {
    challenge: string;
    rpId: string;
    timeout: number;
    userVerification: UserVerificationRequirement;
    allowCredentials: Array<{ type: 'public-key'; id: string }>;
  };

  let assertion: PublicKeyCredential | null;
  try {
    assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: base64urlToBuffer(opts.challenge),
        rpId: opts.rpId,
        timeout: opts.timeout,
        userVerification: opts.userVerification,
        allowCredentials: (opts.allowCredentials || []).map((c) => ({
          type: 'public-key',
          id: base64urlToBuffer(c.id),
        })),
      },
    })) as PublicKeyCredential | null;
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Fingerprint verification cancelled or timed out.'
          : err instanceof Error
            ? err.message
            : 'Fingerprint login cancelled.',
    };
  }

  if (!assertion) {
    return { ok: false, error: 'Biometric assertion failed.' };
  }

  const response = assertion.response as AuthenticatorAssertionResponse;
  const verifyRes = await fetch('/api/auth/passkey/login-verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      credentialId: bufferToBase64url(assertion.rawId),
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      authenticatorData: bufferToBase64url(response.authenticatorData),
      signature: bufferToBase64url(response.signature),
    }),
  });

  const verifyJson = await verifyRes.json();
  if (!verifyRes.ok || !verifyJson.ok) {
    return { ok: false, error: verifyJson.error || 'Biometric login failed.' };
  }
  return { ok: true, user: verifyJson.user };
}
