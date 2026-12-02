import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  decodeQrFromImageFile,
  decodeQrFromVideoElement,
  verifyTransactionPayload,
  type VerificationResult,
} from '../lib/qrVerify';
import { InvoiceReceiptModal } from './InvoiceReceiptModal';
import type { InvoiceData } from '../lib/invoice';
import type { StoreState } from '../types';

interface TransactionVerifierProps {
  store: StoreState;
}

type InputTab = 'upload' | 'camera' | 'manual';

export const TransactionVerifier: React.FC<TransactionVerifierProps> = ({ store }) => {
  const [inputTab, setInputTab] = useState<InputTab>('upload');
  const [manualQuery, setManualQuery] = useState('');
  const [decoding, setDecoding] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [showRawPayload, setShowRawPayload] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const quickSamples = useMemo(() => {
    const samples: { label: string; value: string }[] = [];
    if (store.orders[0]) {
      samples.push({ label: store.orders[0].id, value: store.orders[0].id });
    }
    if (store.transactions[0]) {
      samples.push({ label: store.transactions[0].id, value: store.transactions[0].id });
    }
    if (store.parcels[0]) {
      samples.push({
        label: store.parcels[0].trackingCode,
        value: store.parcels[0].trackingCode,
      });
    }
    return samples;
  }, [store.orders, store.parcels, store.transactions]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (inputTab !== 'camera') {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [inputTab, stopCamera]);

  const runVerification = useCallback(
    (payload: string) => {
      setScanError(null);
      setShowRawPayload(false);
      const verified = verifyTransactionPayload(payload, store);
      setResult(verified);
    },
    [store]
  );

  const startCamera = async () => {
    setCameraError(null);
    setScanError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Use Upload QR instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(
        'Camera permission denied or blocked in embedded frame. Upload a QR screenshot or invoice PNG instead.'
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (!cameraActive) return;
    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas');
    }

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      const scratch = scratchCanvasRef.current;
      if (!video || !scratch) return;
      const decoded = decodeQrFromVideoElement(video, scratch);
      if (decoded) {
        stopCamera();
        runVerification(decoded);
      }
    }, 240);

    return () => window.clearInterval(timer);
  }, [cameraActive, runVerification, stopCamera]);

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setDecoding(true);
    setScanError(null);
    try {
      const decoded = await decodeQrFromImageFile(file);
      if (!decoded) {
        setScanError(
          'No QR code detected in that image. Upload a KampusGo PNG receipt or clear photo of the QR matrix.'
        );
        return;
      }
      runVerification(decoded);
    } catch {
      setScanError('Could not read the selected image file. Please try a PNG or JPG screenshot.');
    } finally {
      setDecoding(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    runVerification(manualQuery.trim());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand/12 text-brand dark:text-brand-glow flex items-center justify-center shrink-0">
            <QrCode className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
              Transaction QR Verifier
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Scan camera, upload an exported invoice PNG, or check a Transaction ID
            </p>
          </div>
        </div>

        {/* Input Mode Switcher */}
        <div className="inline-flex p-1 rounded-full bg-zinc-100 dark:bg-white/[0.06] border border-black/6 dark:border-white/10">
          {(
            [
              { id: 'upload', label: 'Upload QR', icon: <Upload className="w-3.5 h-3.5" /> },
              { id: 'camera', label: 'Scan', icon: <Camera className="w-3.5 h-3.5" /> },
              { id: 'manual', label: 'TX ID', icon: <Search className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInputTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                inputTab === tab.id
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mode 1: Image / Exported Receipt PNG Upload */}
      {inputTab === 'upload' && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const dropped = e.dataTransfer.files?.[0];
            void handleImageFile(dropped);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`rounded-2xl border border-dashed p-5 sm:p-6 text-center cursor-pointer transition-colors ${
            dragOver
              ? 'border-brand bg-brand/10'
              : 'border-zinc-300 dark:border-white/15 bg-zinc-50/70 dark:bg-white/[0.02] hover:border-brand/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              void handleImageFile(chosen);
            }}
          />
          <div className="w-11 h-11 rounded-2xl bg-brand/12 text-brand dark:text-brand-glow flex items-center justify-center mx-auto mb-2.5">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-zinc-900 dark:text-white">
            {decoding ? 'Decoding QR matrix' : 'Upload QR Image or Exported Invoice PNG'}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Drop a PNG, JPG, or KampusGo invoice receipt here or click to browse
          </p>
        </div>
      )}

      {/* Mode 2: Live Camera Scanner */}
      {inputTab === 'camera' && (
        <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-zinc-950 text-white overflow-hidden">
          {cameraActive ? (
            <div className="relative aspect-video max-h-64 w-full bg-black flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-40 h-40 rounded-2xl border-2 border-brand-glow/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
              </div>
              <button
                type="button"
                onClick={stopCamera}
                className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-black"
              >
                <X className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            </div>
          ) : (
            <div className="p-6 text-center space-y-3">
              <Camera className="w-7 h-7 text-brand-glow mx-auto" />
              <div>
                <p className="text-sm font-semibold">Live QR Camera Scanner</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Point your camera at any KampusGo invoice QR code to verify authenticity
                </p>
              </div>
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Start Camera Scan</span>
              </button>
              {cameraError && (
                <p className="text-xs text-amber-400 max-w-md mx-auto">{cameraError}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mode 3: Manual TX ID / QR JSON Check */}
      {inputTab === 'manual' && (
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              placeholder="Enter Order ID, Tracking Code, TX ID, or paste QR JSON"
              className="flex-1 min-h-[42px] px-4 py-2 rounded-full bg-zinc-100 dark:bg-white/[0.06] border border-black/8 dark:border-white/10 text-xs sm:text-sm font-mono-tabular focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              className="min-h-[42px] px-5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover shrink-0"
            >
              Verify Record
            </button>
          </div>
          {quickSamples.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-zinc-500 dark:text-zinc-400 mr-1">Quick check:</span>
              {quickSamples.map((sample) => (
                <button
                  key={sample.value}
                  type="button"
                  onClick={() => {
                    setManualQuery(sample.value);
                    runVerification(sample.value);
                  }}
                  className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200 font-mono-tabular hover:bg-brand/15 hover:text-brand-ink dark:hover:text-brand-glow transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          )}
        </form>
      )}

      {scanError && (
        <div className="rounded-xl px-3.5 py-2.5 bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{scanError}</span>
        </div>
      )}

      {/* Verification Result Card */}
      {result && (
        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            result.status === 'verified'
              ? 'bg-emerald-500/8 border-emerald-500/25'
              : result.status === 'mismatch'
              ? 'bg-rose-500/8 border-rose-500/25'
              : result.status === 'external_kampusgo'
              ? 'bg-brand/8 border-brand/25'
              : 'bg-amber-500/8 border-amber-500/25'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {result.status === 'verified' ? (
                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : result.status === 'external_kampusgo' ? (
                <CheckCircle2 className="w-5 h-5 text-brand shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    result.status === 'mismatch' ? 'text-rose-500' : 'text-amber-500'
                  }`}
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                  {result.headline}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5 [overflow-wrap:anywhere]">
                  {result.detail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setResult(null)}
              aria-label="Dismiss verification result"
              className="w-7 h-7 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-black/8 dark:border-white/10">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Transaction ID</p>
              <p className="font-mono-tabular font-semibold truncate">
                {result.parsed.txId || '—'}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Amount</p>
              <p className="font-mono-tabular font-semibold truncate">
                {result.parsed.amount || '—'}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">From</p>
              <p className="font-medium truncate">{result.parsed.from || '—'}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">To / Merchant</p>
              <p className="font-medium truncate">{result.parsed.to || '—'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowRawPayload((v) => !v)}
              className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:underline"
            >
              {showRawPayload ? 'Hide decoded payload' : 'Inspect decoded payload'}
            </button>

            {result.invoice && (
              <button
                type="button"
                onClick={() => setActiveInvoice(result.invoice!)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Open Official Invoice</span>
              </button>
            )}
          </div>

          {showRawPayload && (
            <pre className="p-2.5 rounded-xl bg-black/5 dark:bg-black/30 text-[11px] font-mono-tabular overflow-x-auto whitespace-pre-wrap break-all">
              {result.rawText}
            </pre>
          )}
        </div>
      )}

      <InvoiceReceiptModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
};
