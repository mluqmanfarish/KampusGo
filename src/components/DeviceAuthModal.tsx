import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Lock,
  ScanFace,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  checkBiometricCapability,
  DEFAULT_DEVICE_PIN,
  enrollDeviceBiometric,
  verifyDeviceBiometric,
  type BiometricCapability,
  type DeviceAuthState,
} from '../lib/deviceAuth';
import { KampusGoAppIcon } from './KampusGoBrand';

interface DeviceAuthSettingsModalProps {
  open: boolean;
  state: DeviceAuthState;
  onChangeState: (next: DeviceAuthState) => void;
  onLockNow: () => void;
  onClose: () => void;
}

export const DeviceAuthSettingsModal: React.FC<DeviceAuthSettingsModalProps> = ({
  open,
  state,
  onChangeState,
  onLockNow,
  onClose,
}) => {
  const [capability, setCapability] = useState<BiometricCapability | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(
    null
  );
  const [pinDraft, setPinDraft] = useState(state.pin);

  useEffect(() => {
    if (!open) return;
    setPinDraft(state.pin);
    setStatusMsg(null);
    let active = true;
    void checkBiometricCapability().then((cap) => {
      if (active) setCapability(cap);
    });
    return () => {
      active = false;
    };
  }, [open, state.pin]);

  if (!open) return null;

  const isAppleFace = /Face ID/i.test(state.deviceLabel);
  const BiometricIcon = isAppleFace ? ScanFace : Fingerprint;

  const handleEnrollBiometric = async () => {
    setBusy(true);
    setStatusMsg(null);
    const res = await enrollDeviceBiometric();
    setBusy(false);

    if (res.ok && res.credentialId) {
      onChangeState({
        ...state,
        enabled: true,
        biometricEnrolled: true,
        credentialId: res.credentialId,
        deviceLabel: capability?.biometricName || state.deviceLabel,
        enrolledAt: new Date().toISOString(),
        lastVerifiedAt: new Date().toISOString(),
      });
      setStatusMsg({
        kind: 'ok',
        text: `${capability?.biometricName || 'Device Biometrics'} enrolled cleanly for this device.`,
      });
      return;
    }

    setStatusMsg({
      kind: res.reason === 'blocked_iframe' ? 'warn' : 'err',
      text: res.message || 'Biometric setup could not be completed.',
    });
  };

  const handleTestBiometric = async () => {
    setBusy(true);
    setStatusMsg(null);
    const res = await verifyDeviceBiometric(state.credentialId);
    setBusy(false);

    if (res.ok) {
      onChangeState({
        ...state,
        lastVerifiedAt: new Date().toISOString(),
      });
      setStatusMsg({
        kind: 'ok',
        text: `Verified with ${state.deviceLabel} just now.`,
      });
      return;
    }

    setStatusMsg({
      kind: res.reason === 'blocked_iframe' ? 'warn' : 'err',
      text: res.message || 'Verification cancelled.',
    });
  };

  const handleRemoveBiometric = () => {
    onChangeState({
      ...state,
      enabled: false,
      biometricEnrolled: false,
      credentialId: null,
      enrolledAt: null,
    });
    setStatusMsg({
      kind: 'warn',
      text: 'Device passkey removed. You can re-enroll anytime.',
    });
  };

  const handleEnablePinOnly = () => {
    onChangeState({
      ...state,
      enabled: true,
      lastVerifiedAt: new Date().toISOString(),
    });
    setStatusMsg({
      kind: 'ok',
      text: '4-digit Device PIN protection is now active.',
    });
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinDraft)) {
      setStatusMsg({ kind: 'err', text: 'Enter exactly 4 numeric digits for your Device PIN.' });
      return;
    }
    onChangeState({
      ...state,
      pin: pinDraft,
    });
    setStatusMsg({ kind: 'ok', text: 'Updated 4-digit fallback Device PIN.' });
  };

  const toggleRule = (key: 'requireOnAppOpen' | 'requireOnCheckout' | 'requireOnWalletPayout') => {
    onChangeState({
      ...state,
      [key]: !state[key],
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-auth-settings-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] liquid-glass-sheet p-5 sm:p-6 pb-safe max-h-[90dvh] overflow-y-auto space-y-5"
      >
        <div className="w-10 h-1 rounded-full bg-zinc-400/50 dark:bg-white/25 mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                state.enabled
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-brand/15 text-brand dark:text-brand-glow'
              }`}
            >
              <BiometricIcon className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="device-auth-settings-title"
                className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white"
              >
                Device Auth &amp; Biometrics
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {capability?.biometricName || state.deviceLabel} · WebAuthn + 4-digit PIN
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Device Auth settings"
            className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Card */}
        <div className="rounded-[20px] border border-black/8 dark:border-white/10 bg-zinc-50 dark:bg-[#2C2C2E]/65 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
              {state.biometricEnrolled ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : state.enabled ? (
                <Lock className="w-4 h-4 text-emerald-500" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-500" />
              )}
              <span>
                {state.biometricEnrolled
                  ? `${state.deviceLabel} Enrolled`
                  : state.enabled
                    ? 'Device PIN Lock Active'
                    : 'Not Enabled Yet'}
              </span>
            </span>

            <span className="text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
              {capability?.inIframe
                ? 'Iframe Preview'
                : capability?.platformAvailable
                  ? 'Sensor Ready'
                  : 'PIN Ready'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {!state.biometricEnrolled ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleEnrollBiometric}
                  className="flex-1 min-w-[180px] min-h-[44px] px-4 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover disabled:opacity-50 inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                >
                  <BiometricIcon className="w-4 h-4" />
                  <span>{busy ? 'Waiting for Device...' : `Enable ${state.deviceLabel}`}</span>
                </button>
                {!state.enabled && (
                  <button
                    type="button"
                    onClick={handleEnablePinOnly}
                    className="min-h-[44px] px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 inline-flex items-center justify-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Use PIN Only</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTestBiometric}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  <BiometricIcon className="w-4 h-4" />
                  <span>{busy ? 'Verifying...' : `Test ${state.deviceLabel}`}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRemoveBiometric}
                  className="min-h-[44px] px-4 py-2.5 rounded-full border border-rose-500/35 text-rose-500 text-xs font-semibold hover:bg-rose-500/10 inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Disable</span>
                </button>
              </>
            )}
          </div>

          {!state.biometricEnrolled && state.enabled && (
            <button
              type="button"
              onClick={handleRemoveBiometric}
              className="text-xs font-medium text-rose-500 hover:underline"
            >
              Disable Device PIN Lock
            </button>
          )}
        </div>

        {statusMsg && (
          <p
            className={`text-xs rounded-2xl px-3.5 py-2.5 border ${
              statusMsg.kind === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                : statusMsg.kind === 'warn'
                  ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-300'
                  : 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
            }`}
          >
            {statusMsg.text}
          </p>
        )}

        {/* Protection Scopes (Apple HIG Grouped List) */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 px-1">
            Protection Triggers
          </h3>
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] divide-y divide-black/6 dark:divide-white/8 overflow-hidden">
            {(
              [
                {
                  key: 'requireOnCheckout',
                  title: 'Authorize Student Food Checkout',
                  sub: 'Verify with Face ID / Fingerprint before placing paid orders',
                },
                {
                  key: 'requireOnWalletPayout',
                  title: 'Guard Cafe Bank Payouts',
                  sub: 'Require biometric or PIN check before merchant transfers',
                },
                {
                  key: 'requireOnAppOpen',
                  title: 'Lock KampusGo on Launch',
                  sub: 'Keep orders & wallet private behind lock screen on reopen',
                },
              ] as const
            ).map((item) => {
              const on = state[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleRule(item.key)}
                  className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{item.sub}</p>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                      on ? 'bg-emerald-500 justify-end' : 'bg-zinc-300 dark:bg-zinc-600 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fallback 4-digit PIN */}
        <form
          onSubmit={handleSavePin}
          className="rounded-2xl border border-black/8 dark:border-white/10 p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-brand dark:text-brand-glow" />
              <span>4-Digit Fallback PIN</span>
            </span>
            <span className="text-[11px] text-zinc-500">Default: {DEFAULT_DEVICE_PIN}</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4 digits"
              aria-label="4-digit fallback device PIN"
              className="w-28 min-h-[42px] px-3.5 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-center text-sm font-mono-tabular tracking-[0.25em]"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90"
            >
              Update PIN
            </button>
          </div>
        </form>

        <div className="flex items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              if (!state.enabled) {
                onChangeState({ ...state, enabled: true, requireOnAppOpen: true });
              }
              onClose();
              onLockNow();
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-white/15 inline-flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock App Now</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeviceAuthChallengeModalProps {
  open: boolean;
  actionLabel: string;
  state: DeviceAuthState;
  onSuccess: () => void;
  onCancel: () => void;
}

export const DeviceAuthChallengeModal: React.FC<DeviceAuthChallengeModalProps> = ({
  open,
  actionLabel,
  state,
  onSuccess,
  onCancel,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const autoTriedRef = useRef(false);

  const runBiometric = useCallback(async () => {
    setVerifying(true);
    setErrorMsg(null);
    const res = await verifyDeviceBiometric(state.credentialId);
    setVerifying(false);

    if (res.ok) {
      onSuccess();
      return;
    }
    setErrorMsg(res.message || 'Biometric check failed. Enter your 4-digit PIN below.');
  }, [onSuccess, state.credentialId]);

  useEffect(() => {
    if (!open) {
      autoTriedRef.current = false;
      setPinInput('');
      setErrorMsg(null);
      return;
    }
    if (state.biometricEnrolled && !autoTriedRef.current) {
      autoTriedRef.current = true;
      void runBiometric();
    }
  }, [open, runBiometric, state.biometricEnrolled]);

  if (!open) return null;

  const isAppleFace = /Face ID/i.test(state.deviceLabel);
  const BiometricIcon = isAppleFace ? ScanFace : Fingerprint;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() !== state.pin) {
      setErrorMsg('Incorrect 4-digit Device PIN.');
      return;
    }
    onSuccess();
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-auth-challenge-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-t-[28px] sm:rounded-[28px] liquid-glass-sheet p-5 sm:p-6 pb-safe space-y-4"
      >
        <div className="w-10 h-1 rounded-full bg-zinc-400/50 dark:bg-white/25 mx-auto sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-brand/15 text-brand dark:text-brand-glow flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="device-auth-challenge-title"
                className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white"
              >
                Verify Identity
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{actionLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel verification"
            className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {state.biometricEnrolled && (
          <button
            type="button"
            disabled={verifying}
            onClick={runBiometric}
            className="w-full min-h-[48px] px-4 py-3 rounded-full bg-brand-solid text-white text-sm font-semibold hover:bg-brand-hover disabled:opacity-60 inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <BiometricIcon className="w-5 h-5" />
            <span>
              {verifying ? `Checking ${state.deviceLabel}...` : `Use ${state.deviceLabel}`}
            </span>
          </button>
        )}

        {errorMsg && (
          <p className="text-xs text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-2xl px-3.5 py-2.5">
            {errorMsg}
          </p>
        )}

        <form onSubmit={handlePinSubmit} className="space-y-2.5 pt-1">
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {state.biometricEnrolled ? 'Or enter 4-digit Device PIN' : 'Enter 4-digit Device PIN'}
          </label>
          <div className="flex gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus={!state.biometricEnrolled}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="••••"
              aria-label="Device PIN"
              className="flex-1 min-h-[44px] px-4 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-center text-base font-mono-tabular tracking-[0.35em]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 shrink-0"
            >
              Verify PIN
            </button>
          </div>
          {state.pin === DEFAULT_DEVICE_PIN && (
            <p className="text-[11px] text-zinc-400">Default Device PIN: {DEFAULT_DEVICE_PIN}</p>
          )}
        </form>
      </div>
    </div>
  );
};

interface DeviceLockOverlayProps {
  open: boolean;
  state: DeviceAuthState;
  onUnlocked: () => void;
}

export const DeviceLockOverlay: React.FC<DeviceLockOverlayProps> = ({
  open,
  state,
  onUnlocked,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const isAppleFace = /Face ID/i.test(state.deviceLabel);
  const BiometricIcon = isAppleFace ? ScanFace : Fingerprint;

  const handleBiometricUnlock = async () => {
    setBusy(true);
    setErrorMsg(null);
    const res = await verifyDeviceBiometric(state.credentialId);
    setBusy(false);

    if (res.ok) {
      setPinInput('');
      onUnlocked();
      return;
    }
    setErrorMsg(res.message || 'Could not verify biometrics. Unlock with your 4-digit PIN.');
  };

  const handlePinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() !== state.pin) {
      setErrorMsg('Incorrect 4-digit Device PIN.');
      return;
    }
    setPinInput('');
    setErrorMsg(null);
    onUnlocked();
  };

  return (
    <div className="fixed inset-0 z-[60] ambient-stage bg-[#F3F7F8]/96 dark:bg-[#080C0E]/96 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-[28px] liquid-glass-sheet p-6 sm:p-7 space-y-5 text-center">
        <div className="flex flex-col items-center gap-2.5">
          <KampusGoAppIcon className="w-14 h-14 rounded-[16px] shadow-md shadow-brand/25" />
        </div>

        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">KampusGo Locked</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Verify with {state.biometricEnrolled ? state.deviceLabel : 'your 4-digit Device PIN'} to
            continue.
          </p>
        </div>

        {state.biometricEnrolled && (
          <button
            type="button"
            disabled={busy}
            onClick={handleBiometricUnlock}
            className="w-full min-h-[48px] px-5 py-3 rounded-full bg-brand-solid text-white text-sm font-semibold hover:bg-brand-hover disabled:opacity-60 inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <BiometricIcon className="w-4 h-4" />
            <span>{busy ? 'Checking Biometric...' : `Unlock with ${state.deviceLabel}`}</span>
          </button>
        )}

        {errorMsg && (
          <p className="text-xs text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-2xl px-3.5 py-2.5 text-left">
            {errorMsg}
          </p>
        )}

        <form onSubmit={handlePinUnlock} className="space-y-2.5">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
              setPinInput(digits);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Enter 4-digit PIN"
            aria-label="Unlock with 4-digit Device PIN"
            className="w-full min-h-[46px] px-4 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-center text-base font-mono-tabular tracking-[0.3em]"
          />
          <button
            type="submit"
            className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90"
          >
            Unlock with PIN
          </button>
          {state.pin === DEFAULT_DEVICE_PIN && (
            <p className="text-[11px] text-zinc-400">Default Device PIN: {DEFAULT_DEVICE_PIN}</p>
          )}
        </form>
      </div>
    </div>
  );
};
