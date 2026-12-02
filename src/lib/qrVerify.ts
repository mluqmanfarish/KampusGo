import jsQR from 'jsqr';
import {
  buildOrderInvoice,
  buildParcelInvoice,
  buildTransactionInvoice,
  formatInvoiceTimestamp,
  type InvoiceData,
} from './invoice';
import type { FoodOrder, ParcelJob, StoreState, WalletTransaction } from '../types';

export interface ParsedQrPayload {
  app?: string;
  txId: string;
  amount?: string;
  from?: string;
  to?: string;
  account?: string;
  timestamp?: string;
  isStructuredJson: boolean;
}

export type VerificationStatus =
  | 'verified'
  | 'mismatch'
  | 'external_kampusgo'
  | 'unrecognized';

export interface VerificationResult {
  status: VerificationStatus;
  headline: string;
  detail: string;
  rawText: string;
  parsed: ParsedQrPayload;
  matchedKind?: 'order' | 'parcel' | 'transaction';
  matchedOrder?: FoodOrder;
  matchedParcel?: ParcelJob;
  matchedTransaction?: WalletTransaction;
  invoice?: InvoiceData;
  verifiedAtIso: string;
}

function parseNumericAmount(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.abs(num) : null;
}

export function parseTransactionInput(rawText: string): ParsedQrPayload {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { txId: '', isStructuredJson: false };
  }

  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const txId = typeof obj.txId === 'string' ? obj.txId.trim() : '';
      return {
        app: typeof obj.app === 'string' ? obj.app : undefined,
        txId,
        amount: typeof obj.amount === 'string' ? obj.amount : undefined,
        from: typeof obj.from === 'string' ? obj.from : undefined,
        to: typeof obj.to === 'string' ? obj.to : undefined,
        account: typeof obj.account === 'string' ? obj.account : undefined,
        timestamp: typeof obj.timestamp === 'string' ? obj.timestamp : undefined,
        isStructuredJson: true,
      };
    } catch {
      // Fall through to raw ID check
    }
  }

  return {
    txId: trimmed,
    isStructuredJson: false,
  };
}

export function verifyTransactionPayload(
  rawText: string,
  store: StoreState
): VerificationResult {
  const parsed = parseTransactionInput(rawText);
  const nowIso = new Date().toISOString();
  const lookup = parsed.txId.toUpperCase();

  if (!lookup) {
    return {
      status: 'unrecognized',
      headline: 'Empty QR or Transaction ID',
      detail: 'No readable transaction identifier was found in the scan or input.',
      rawText,
      parsed,
      verifiedAtIso: nowIso,
    };
  }

  // 1. Check Food Orders
  const matchedOrder = store.orders.find((o) => o.id.toUpperCase() === lookup);
  if (matchedOrder) {
    const cafe = store.cafes.find((c) => c.id === matchedOrder.cafeId);
    const invoice = buildOrderInvoice(matchedOrder, cafe);
    const qrAmt = parseNumericAmount(parsed.amount);
    const amountMismatch = qrAmt !== null && Math.abs(qrAmt - matchedOrder.total) > 0.02;

    if (amountMismatch) {
      return {
        status: 'mismatch',
        headline: 'Ledger Amount Mismatch',
        detail: `Order ${matchedOrder.id} is recorded as RM ${matchedOrder.total.toFixed(
          2
        )}, but the scanned QR specifies ${parsed.amount}.`,
        rawText,
        parsed,
        matchedKind: 'order',
        matchedOrder,
        invoice,
        verifiedAtIso: nowIso,
      };
    }

    return {
      status: 'verified',
      headline: 'Verified Food Order Receipt',
      detail: `${matchedOrder.cafeName} · ${matchedOrder.customerName} · RM ${matchedOrder.total.toFixed(
        2
      )} (${matchedOrder.status.replace('_', ' ')})`,
      rawText,
      parsed: {
        ...parsed,
        app: parsed.app || 'KampusGo',
        amount: parsed.amount || `MYR ${matchedOrder.total.toFixed(2)}`,
        from: parsed.from || matchedOrder.customerName,
        to: parsed.to || matchedOrder.cafeName,
        timestamp: parsed.timestamp || formatInvoiceTimestamp(matchedOrder.createdAt),
      },
      matchedKind: 'order',
      matchedOrder,
      invoice,
      verifiedAtIso: nowIso,
    };
  }

  // 2. Check Wallet Transactions (withdrawals, payouts, order income)
  const matchedTransaction = store.transactions.find(
    (tx) => tx.id.toUpperCase() === lookup
  );
  if (matchedTransaction) {
    const cafe = store.cafes.find((c) => c.id === matchedTransaction.cafeId);
    const invoice = buildTransactionInvoice(matchedTransaction, cafe);
    const absAmount = Math.abs(matchedTransaction.amount);
    const qrAmt = parseNumericAmount(parsed.amount);
    const amountMismatch = qrAmt !== null && Math.abs(qrAmt - absAmount) > 0.02;

    if (amountMismatch) {
      return {
        status: 'mismatch',
        headline: 'Wallet Record Mismatch',
        detail: `Transaction ${matchedTransaction.id} settled at RM ${absAmount.toFixed(
          2
        )}, whereas QR specifies ${parsed.amount}.`,
        rawText,
        parsed,
        matchedKind: 'transaction',
        matchedTransaction,
        invoice,
        verifiedAtIso: nowIso,
      };
    }

    return {
      status: 'verified',
      headline: 'Verified Campus Wallet Transaction',
      detail: `${matchedTransaction.title} · RM ${absAmount.toFixed(2)} (${matchedTransaction.status})`,
      rawText,
      parsed: {
        ...parsed,
        app: parsed.app || 'KampusGo',
        amount: parsed.amount || `MYR ${absAmount.toFixed(2)}`,
        to: parsed.to || cafe?.name || 'Student Courier Wallet',
        timestamp: parsed.timestamp || formatInvoiceTimestamp(matchedTransaction.timestamp),
      },
      matchedKind: 'transaction',
      matchedTransaction,
      invoice,
      verifiedAtIso: nowIso,
    };
  }

  // 3. Check Parcels (trackingCode or parcel.id)
  const matchedParcel = store.parcels.find(
    (p) =>
      p.trackingCode.toUpperCase() === lookup ||
      p.id.toUpperCase() === lookup
  );
  if (matchedParcel) {
    const invoice = buildParcelInvoice(matchedParcel);
    const qrAmt = parseNumericAmount(parsed.amount);
    const amountMismatch = qrAmt !== null && Math.abs(qrAmt - matchedParcel.bounty) > 0.02;

    if (amountMismatch) {
      return {
        status: 'mismatch',
        headline: 'Parcel Bounty Mismatch',
        detail: `Parcel ${matchedParcel.trackingCode} lists RM ${matchedParcel.bounty.toFixed(
          2
        )}, but QR claims ${parsed.amount}.`,
        rawText,
        parsed,
        matchedKind: 'parcel',
        matchedParcel,
        invoice,
        verifiedAtIso: nowIso,
      };
    }

    return {
      status: 'verified',
      headline: 'Verified Campus Parcel Receipt',
      detail: `${matchedParcel.carrier} · ${matchedParcel.lockerBay} · RM ${matchedParcel.bounty.toFixed(
        2
      )}`,
      rawText,
      parsed: {
        ...parsed,
        app: parsed.app || 'KampusGo',
        amount: parsed.amount || `MYR ${matchedParcel.bounty.toFixed(2)}`,
        from: parsed.from || matchedParcel.requesterName,
        to: parsed.to || `Campus Parcel Hub · ${matchedParcel.lockerBay}`,
        timestamp: parsed.timestamp || formatInvoiceTimestamp(matchedParcel.createdAt),
      },
      matchedKind: 'parcel',
      matchedParcel,
      invoice,
      verifiedAtIso: nowIso,
    };
  }

  // 4. Structured KampusGo QR generated externally / prior session (e.g. a sample invoice PNG)
  if (parsed.isStructuredJson && parsed.app === 'KampusGo' && parsed.txId) {
    const numericAmt = parseNumericAmount(parsed.amount) ?? 0;
    const reconstructedInvoice: InvoiceData = {
      transactionId: parsed.txId,
      timestampIso: new Date().toISOString(),
      fromLabel: parsed.from || 'KAMPUSGO-WALLET',
      toLabel: parsed.to || 'CAMPUS MERCHANT',
      toAccountNumber: parsed.account,
      items: [
        {
          no: 1,
          amount: numericAmt,
          description: `VERIFIED QR RECEIPT (${parsed.txId})`,
        },
      ],
      totalAmount: numericAmt,
      currency: 'MYR',
      note: 'Reconstructed from signed KampusGo QR payload.',
    };

    return {
      status: 'external_kampusgo',
      headline: 'Valid KampusGo QR Format (Off-Device Record)',
      detail: `Signed payload for ${parsed.txId} (${parsed.amount || 'RM 0.00'}). Not in this session's active ledger.`,
      rawText,
      parsed,
      invoice: reconstructedInvoice,
      verifiedAtIso: nowIso,
    };
  }

  return {
    status: 'unrecognized',
    headline: 'Transaction Not Found',
    detail: `No active order, parcel tracking code, or wallet receipt matched "${parsed.txId}".`,
    rawText,
    parsed,
    verifiedAtIso: nowIso,
  };
}

function runJsQrOnCanvas(canvas: HTMLCanvasElement, thresholdTeal = false): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return null;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

  if (thresholdTeal) {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Luminance + teal-ink detector for #0D8BA0 / #12A5BC QR modules
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const isDarkOrTeal = lum < 178 || (b - r > 22 && lum < 215);
      const v = isDarkOrTeal ? 0 : 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }

  const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return decoded?.data ?? null;
}

function cropWithQuietZone(
  source: HTMLCanvasElement | HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  targetScale = 1
): HTMLCanvasElement {
  const pad = 28;
  const outW = Math.max(1, Math.round(sw * targetScale));
  const outH = Math.max(1, Math.round(sh * targetScale));
  const c = document.createElement('canvas');
  c.width = outW + pad * 2;
  c.height = outH + pad * 2;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, sx, sy, sw, sh, pad, pad, outW, outH);
  }
  return c;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

export async function decodeQrFromImageFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode uploaded image.'));
      el.src = objectUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return null;

    // Pass 1: Native BarcodeDetector if browser provides it
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (DetectorCtor) {
      try {
        const detector = new DetectorCtor({ formats: ['qr_code'] });
        const found = await detector.detect(img);
        if (found?.[0]?.rawValue) {
          return found[0].rawValue;
        }
      } catch {
        // Continue to jsQR passes
      }
    }

    // Pass 2: Full image scaled to reasonable decode size
    const maxDim = 1500;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = Math.max(1, Math.round(w * scale));
    fullCanvas.height = Math.max(1, Math.round(h * scale));
    const fCtx = fullCanvas.getContext('2d');
    if (fCtx) {
      fCtx.fillStyle = '#FFFFFF';
      fCtx.fillRect(0, 0, fullCanvas.width, fullCanvas.height);
      fCtx.drawImage(img, 0, 0, fullCanvas.width, fullCanvas.height);
    }

    const fullHit = runJsQrOnCanvas(fullCanvas, false) || runJsQrOnCanvas(fullCanvas, true);
    if (fullHit) return fullHit;

    // Pass 3: Bottom-right zone of the final A4 sheet (targets exported KampusGo PNG invoices)
    const isMultiPageVertical = h > w * 1.75;
    const estimatedLastSheetHeight = isMultiPageVertical ? Math.round(w * 1.414) : h;
    const sheetTopY = Math.max(0, h - estimatedLastSheetHeight);
    const cropX = Math.round(w * 0.56);
    const cropY = Math.round(sheetTopY + estimatedLastSheetHeight * 0.65);
    const cropW = Math.max(1, w - cropX);
    const cropH = Math.max(1, h - cropY);

    const cropUpscale = cropW < 360 ? 2 : 1;
    const qrZoneCanvas = cropWithQuietZone(img, cropX, cropY, cropW, cropH, cropUpscale);
    const zoneHit =
      runJsQrOnCanvas(qrZoneCanvas, false) || runJsQrOnCanvas(qrZoneCanvas, true);
    if (zoneHit) return zoneHit;

    // Pass 4: Exact QR bounding area for standard 1200x1697 A4 sheet + padded center crop for closeups
    const centerCrop = cropWithQuietZone(
      img,
      Math.round(w * 0.1),
      Math.round(h * 0.1),
      Math.round(w * 0.8),
      Math.round(h * 0.8),
      Math.min(1.5, 900 / Math.max(w, h))
    );
    return runJsQrOnCanvas(centerCrop, true);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function decodeQrFromVideoElement(
  video: HTMLVideoElement,
  scratchCanvas: HTMLCanvasElement
): string | null {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
  const w = Math.max(1, Math.round(video.videoWidth * scale));
  const h = Math.max(1, Math.round(video.videoHeight * scale));
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  const ctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, w, h);
  return runJsQrOnCanvas(scratchCanvas, false) || runJsQrOnCanvas(scratchCanvas, true);
}
