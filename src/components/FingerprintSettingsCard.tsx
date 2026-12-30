import { useEffect, useState } from 'react';
import { CheckCircle2, Fingerprint, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import {
  deleteRegisteredFingerprint,
  detectDeviceLabel,
  getDeviceFingerprintId,
  isBiometricSupported,
  listRegisteredFingerprints,
  registerBiometricFingerprint,
  type BiometricCredentialRow,
} from '../utils/biometricAuth';

interface FingerprintSettingsCardProps {
  portalDark: boolean;
  onNotify?: (msg: string) => void;
}

export function FingerprintSettingsCard({
  portalDark,
  onNotify,
}: FingerprintSettingsCardProps) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [fpVisitorId, setFpVisitorId] = useState<string>('');
  const [deviceName, setDeviceName] = useState<string>(detectDeviceLabel);
  const [credentials, setCredentials] = useState<BiometricCredentialRow[]>([]);
  const [registering, setRegistering] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const subCls = portalDark
    ? 'border-white/10 bg-white/[0.03]'
    : 'border-slate-200/80 bg-[#F8FAFC]';
  const inputCls = portalDark
    ? 'border-white/12 bg-[#141A26] text-white placeholder:text-slate-500'
    : 'border-slate-200 bg-white text-[#0F172A] placeholder:text-slate-400';

  const loadCredentials = async () => {
    const list = await listRegisteredFingerprints();
    setCredentials(list);
  };

  useEffect(() => {
    isBiometricSupported().then(setSupported);
    getDeviceFingerprintId().then(setFpVisitorId);
    loadCredentials();
  }, []);

  const handleAddFingerprint = async () => {
    setRegistering(true);
    setStatusMsg(null);
    try {
      const res = await registerBiometricFingerprint(deviceName);
      if (res.ok && res.credential) {
        setStatusMsg({
          type: 'ok',
          text: `Fingerprint registered for "${res.credential.device_name}". You can now sign in with one touch!`,
        });
        onNotify?.('Fingerprint added successfully');
        await loadCredentials();
      } else {
        setStatusMsg({ type: 'err', text: res.error || 'Could not register fingerprint.' });
      }
    } finally {
      setRegistering(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await deleteRegisteredFingerprint(id);
    if (ok) {
      setCredentials((prev) => prev.filter((c) => c.id !== id));
      onNotify?.('Fingerprint removed');
    }
  };

  return (
    <div className={`space-y-4 rounded-2xl border p-5 sm:p-6 ${subCls}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs font-bold text-teal-600 uppercase dark:text-teal-400">
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
            <span>Biometric &amp; FingerprintJS Passkey</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Bind your device&apos;s hardware fingerprint (Windows Hello, Touch ID, Android
            Biometrics) with FingerprintJS device verification for instant one-touch login.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
            supported
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
              : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
          }`}
        >
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          <span>
            {supported === null
              ? 'Checking Device...'
              : supported
                ? 'Biometrics Supported'
                : 'Unsupported Browser/Device'}
          </span>
        </span>
      </div>

      {fpVisitorId && (
        <div className="font-mono text-[10.5px] text-slate-400">
          FingerprintJS Device ID:{' '}
          <span className="font-semibold text-teal-600 dark:text-teal-400">
            {fpVisitorId.slice(0, 12)}…
          </span>
        </div>
      )}

      {statusMsg && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 font-mono text-xs ${
            statusMsg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <input
          value={deviceName}
          onChange={(e) => setDeviceName(e.target.value)}
          placeholder="Device Label (e.g. My Laptop Touch ID)"
          className={`min-w-[220px] flex-1 rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
        />
        <button
          type="button"
          onClick={handleAddFingerprint}
          disabled={registering || supported === false}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-50 dark:bg-teal-500 dark:text-[#070B12]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{registering ? 'Waiting for Sensor...' : 'Add Fingerprint'}</span>
        </button>
      </div>

      {credentials.length > 0 && (
        <div className="space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
          <div className="font-mono text-[10px] font-bold uppercase opacity-65">
            Registered Biometric Devices ({credentials.length})
          </div>
          {credentials.map((cred) => (
            <div
              key={cred.id}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${inputCls}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                  <span className="truncate">{cred.device_name}</span>
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  Added {new Date(cred.created_at).toLocaleDateString()}
                  {cred.last_used_at
                    ? ` · Last used ${new Date(cred.last_used_at).toLocaleDateString()}`
                    : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(cred.id)}
                aria-label={`Remove ${cred.device_name}`}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
