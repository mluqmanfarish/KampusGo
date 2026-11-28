export interface DeviceAuthState {
  enabled: boolean;
  biometricEnrolled: boolean;
  credentialId: string | null;
  deviceLabel: string;
  enrolledAt: string | null;
  requireOnAppOpen: boolean;
  requireOnCheckout: boolean;
  requireOnWalletPayout: boolean;
  pin: string;
  lastVerifiedAt: string | null;
}

export interface BiometricCapability {
  supported: boolean;
  platformAvailable: boolean;
  inIframe: boolean;
  biometricName: string;
}

export interface BiometricActionResult {
  ok: boolean;
  credentialId?: string;
  reason?: 'blocked_iframe' | 'cancelled' | 'unsupported' | 'error';
  message?: string;
}

const STORAGE_KEY = 'quaddrop_device_auth_v1';

export const DEFAULT_DEVICE_PIN = '4820';

export function detectBiometricName(): string {
  if (typeof navigator === 'undefined') return 'Device Biometrics';
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad/i.test(ua)) return 'Face ID / Touch ID';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Touch ID';
  if (/Android/i.test(ua)) return 'Android Fingerprint / Biometrics';
  if (/Windows/i.test(ua)) return 'Windows Hello';
  return 'Device Biometrics';
}

export function getDefaultDeviceAuthState(): DeviceAuthState {
  return {
    enabled: false,
    biometricEnrolled: false,
    credentialId: null,
    deviceLabel: detectBiometricName(),
    enrolledAt: null,
    requireOnAppOpen: false,
    requireOnCheckout: true,
    requireOnWalletPayout: true,
    pin: DEFAULT_DEVICE_PIN,
    lastVerifiedAt: null,
  };
}

export function loadDeviceAuthState(): DeviceAuthState {
  const fallback = getDefaultDeviceAuthState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DeviceAuthState>;
    return {
      ...fallback,
      ...parsed,
      deviceLabel: parsed.deviceLabel || fallback.deviceLabel,
      pin: typeof parsed.pin === 'string' && /^\d{4}$/.test(parsed.pin) ? parsed.pin : fallback.pin,
    };
  } catch {
    return fallback;
  }
}

export function saveDeviceAuthState(state: DeviceAuthState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function uint8ToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUint8(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function randomChallenge(length = 32): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

export async function checkBiometricCapability(): Promise<BiometricCapability> {
  const biometricName = detectBiometricName();
  const inIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  if (
    typeof window === 'undefined' ||
    typeof window.PublicKeyCredential === 'undefined' ||
    typeof navigator === 'undefined' ||
    !navigator.credentials
  ) {
    return { supported: false, platformAvailable: false, inIframe, biometricName };
  }

  try {
    const platformAvailable =
      typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
        ? await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        : false;
    return { supported: true, platformAvailable, inIframe, biometricName };
  } catch {
    return { supported: true, platformAvailable: false, inIframe, biometricName };
  }
}

function classifyWebAuthnError(err: unknown, mode: 'create' | 'get'): BiometricActionResult {
  const inIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const domName = err instanceof DOMException ? err.name : err instanceof Error ? err.name : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('permissions policy') ||
    lower.includes('publickey-credentials') ||
    (inIframe && (domName === 'NotAllowedError' || domName === 'SecurityError'))
  ) {
    return {
      ok: false,
      reason: 'blocked_iframe',
      message:
        'Embedded preview iframe restricts native WebAuthn biometrics. Open the deployed Cloudflare/standalone link for native Fingerprint / Face ID, or verify with your 4-digit Device PIN.',
    };
  }

  if (domName === 'NotAllowedError') {
    return {
      ok: false,
      reason: 'cancelled',
      message:
        mode === 'create'
          ? 'Biometric enrollment was cancelled or timed out on this device.'
          : 'Biometric prompt was cancelled or timed out. Use your 4-digit Device PIN instead.',
    };
  }

  if (domName === 'NotSupportedError' || domName === 'SecurityError') {
    return {
      ok: false,
      reason: 'unsupported',
      message:
        'This browser or origin does not expose a platform biometric authenticator. You can use the 4-digit Device PIN lock instead.',
    };
  }

  return {
    ok: false,
    reason: 'error',
    message: rawMessage || 'Could not complete device biometric verification.',
  };
}

export async function enrollDeviceBiometric(): Promise<BiometricActionResult> {
  if (
    typeof window === 'undefined' ||
    typeof window.PublicKeyCredential === 'undefined' ||
    !navigator.credentials?.create
  ) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'WebAuthn biometrics are not supported in this browser. Enable 4-digit Device PIN instead.',
    };
  }

  try {
    const userId = randomChallenge(16);
    const challenge = randomChallenge(32);

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'KampusGo · CFS IIUM',
        },
        user: {
          id: userId,
          name: 'sufi@iium.edu.my',
          displayName: 'Sufi · CFS IIUM',
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 45000,
        attestation: 'none',
      },
    });

    if (!(credential instanceof PublicKeyCredential)) {
      return {
        ok: false,
        reason: 'error',
        message: 'No biometric passkey returned by the device.',
      };
    }

    const credentialId = uint8ToBase64Url(new Uint8Array(credential.rawId));
    return { ok: true, credentialId };
  } catch (err) {
    return classifyWebAuthnError(err, 'create');
  }
}

export async function verifyDeviceBiometric(
  credentialId?: string | null
): Promise<BiometricActionResult> {
  if (
    typeof window === 'undefined' ||
    typeof window.PublicKeyCredential === 'undefined' ||
    !navigator.credentials?.get
  ) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'WebAuthn biometrics are unavailable here. Verify with your 4-digit Device PIN.',
    };
  }

  try {
    const challenge = randomChallenge(32);
    const publicKey: PublicKeyCredentialRequestOptions = {
      challenge,
      userVerification: 'required',
      timeout: 45000,
      ...(credentialId
        ? {
            allowCredentials: [
              {
                id: base64UrlToUint8(credentialId),
                type: 'public-key',
                transports: ['internal'],
              },
            ],
          }
        : {}),
    };

    const assertion = await navigator.credentials.get({ publicKey });
    if (!(assertion instanceof PublicKeyCredential)) {
      return {
        ok: false,
        reason: 'error',
        message: 'Device verification did not return a credential.',
      };
    }

    return {
      ok: true,
      credentialId: uint8ToBase64Url(new Uint8Array(assertion.rawId)),
    };
  } catch (err) {
    return classifyWebAuthnError(err, 'get');
  }
}
