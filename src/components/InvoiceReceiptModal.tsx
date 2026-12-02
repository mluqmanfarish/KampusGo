import React, { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, X, FileCheck2, FileDown } from 'lucide-react';
import {
  downloadInvoicePdf,
  downloadInvoicePng,
  estimateInvoicePageCount,
  formatInvoiceTimestamp,
  formatMyrAmount,
  type InvoiceData,
} from '../lib/invoice';

interface InvoiceReceiptModalProps {
  invoice: InvoiceData | null;
  onClose: () => void;
}

const TealQrMatrix: React.FC<{ payload: string }> = ({ payload }) => {
  const matrix = useMemo(() => {
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const cells: { x: number; y: number }[] = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (qr.modules.get(y, x)) {
          cells.push({ x, y });
        }
      }
    }
    return { size, cells };
  }, [payload]);

  return (
    <svg
      viewBox={`0 0 ${matrix.size} ${matrix.size}`}
      role="img"
      aria-label="Transaction verification QR code"
      className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-white"
    >
      {matrix.cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={1}
          height={1}
          fill="#0D8BA0"
        />
      ))}
    </svg>
  );
};

export const InvoiceReceiptModal: React.FC<InvoiceReceiptModalProps> = ({
  invoice,
  onClose,
}) => {
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const [exportNote, setExportNote] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const qrPayload = useMemo(() => {
    if (!invoice) return '';
    return JSON.stringify({
      app: 'KampusGo',
      txId: invoice.transactionId,
      amount: `${invoice.currency || 'MYR'} ${invoice.totalAmount.toFixed(2)}`,
      from: invoice.fromLabel,
      to: invoice.toLabel,
      account: invoice.toAccountNumber,
      timestamp: formatInvoiceTimestamp(invoice.timestampIso),
    });
  }, [invoice]);

  const pageCount = useMemo(() => {
    if (!invoice) return 1;
    return estimateInvoicePageCount(invoice);
  }, [invoice]);

  if (!invoice) return null;

  const handleDownloadPdf = async () => {
    setExporting('pdf');
    setExportNote(null);
    try {
      await downloadInvoicePdf(invoice);
      setExportNote({
        type: 'ok',
        text: `Downloaded ${pageCount > 1 ? `${pageCount}-page ` : ''}KampusGo-Invoice-${invoice.transactionId}.pdf`,
      });
    } catch {
      setExportNote({
        type: 'err',
        text: 'Could not generate PDF file. Try PNG download instead.',
      });
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    setExporting('png');
    setExportNote(null);
    try {
      await downloadInvoicePng(invoice);
      setExportNote({
        type: 'ok',
        text: `Downloaded ${pageCount > 1 ? `${pageCount}-page stitched ` : ''}KampusGo-Invoice-${invoice.transactionId}.png`,
      });
    } catch {
      setExportNote({
        type: 'err',
        text: 'Could not generate PNG image.',
      });
    } finally {
      setExporting(null);
    }
  };

  const handlePrint = () => {
    setExportNote(null);
    try {
      window.print();
    } catch {
      setExportNote({
        type: 'err',
        text: 'Browser print is restricted in this frame — use Download PDF above.',
      });
    }
  };

  const currency = invoice.currency || 'MYR';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs invoice-modal-backdrop"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[94dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] liquid-glass-sheet overflow-hidden invoice-modal-shell"
      >
        {/* Modal Action Toolbar (Hidden when printing) */}
        <div className="no-print shrink-0 px-4 sm:px-6 py-3.5 border-b border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <FileCheck2 className="w-4 h-4 text-brand dark:text-brand-glow shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white truncate font-mono-tabular">
              Invoice · {invoice.transactionId}
            </span>
            {pageCount > 1 && (
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-brand/12 text-brand-ink dark:text-brand-glow text-[11px] font-semibold shrink-0">
                {pageCount} A4 pages
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover active:scale-95 transition-colors disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{exporting === 'pdf' ? 'Generating PDF' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => void handleDownloadPng()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 active:scale-95 transition-opacity disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{exporting === 'png' ? 'Saving' : 'PNG'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              aria-label="Print invoice"
              title="Print invoice"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/15"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice receipt"
              className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-700 dark:text-zinc-200 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-white/15"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {exportNote && (
          <div
            className={`no-print shrink-0 px-4 sm:px-6 py-2 text-xs font-medium border-b ${
              exportNote.type === 'ok'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
            }`}
          >
            {exportNote.text}
          </div>
        )}

        {/* Scrollable White Paper Receipt Sheet */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 bg-slate-200/70 dark:bg-black/40 invoice-scroll-wrap">
          <article className="invoice-print-sheet bg-white text-slate-900 rounded-xl sm:rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden mx-auto max-w-[680px]">
            {/* Top Header Area */}
            <div className="px-5 sm:px-10 pt-6 sm:pt-8 pb-6 sm:pb-7 space-y-6">
              <div className="flex items-center justify-between gap-3">
                {pageCount > 1 ? (
                  <span className="no-print text-[11px] font-semibold text-[#0D8BA0] bg-[#12A5BC]/10 px-2.5 py-1 rounded-full">
                    Exports as {pageCount} A4 pages
                  </span>
                ) : (
                  <span />
                )}
                <img
                  src="/assets/aistudio/output-smallpngtools__1__073ff4b4.png"
                  alt="KampusGo"
                  className="h-9 sm:h-12 w-auto object-contain"
                />
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-3xl sm:text-[42px] font-normal tracking-tight text-[#12A5BC] leading-none">
                  INVOICE
                </h1>

                <div className="text-right">
                  <p className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-[#0D8BA0]">
                    TRANSACTION TIMESTAMP
                  </p>
                  <p className="text-xs sm:text-sm italic font-medium text-slate-900 mt-1 tabular-nums">
                    {formatInvoiceTimestamp(invoice.timestampIso)}
                  </p>
                </div>
              </div>
            </div>

            {/* Signature Teal Gradient Banner: FROM -> Divider ◆ -> TO */}
            <div
              className="text-white py-5 sm:py-6"
              style={{
                background: 'linear-gradient(115deg, #00778F 0%, #12A5BC 54%, #00566B 100%)',
              }}
            >
              <div className="px-5 sm:px-10 pb-4 sm:pb-5 min-w-0">
                <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-white/85">
                  FROM
                </p>
                <p className="text-base sm:text-xl font-bold uppercase tracking-tight mt-0.5 [overflow-wrap:anywhere]">
                  {invoice.fromLabel}
                </p>
                {invoice.fromSublabel && (
                  <p className="text-xs text-white/85 mt-0.5 [overflow-wrap:anywhere]">
                    {invoice.fromSublabel}
                  </p>
                )}
              </div>

              <div className="flex items-center pr-5 sm:pr-10">
                <div className="h-[1.5px] flex-1 bg-white/95" />
                <div className="w-2 h-2 bg-white rotate-45 shrink-0" />
              </div>

              <div className="px-5 sm:px-10 pt-4 sm:pt-5 min-w-0">
                <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-white/85">
                  TO
                </p>
                <p className="text-base sm:text-xl font-bold uppercase tracking-tight mt-0.5 [overflow-wrap:anywhere]">
                  {invoice.toLabel}
                </p>
                {invoice.toAccountNumber && (
                  <p className="text-sm sm:text-base font-medium font-mono-tabular tracking-wide text-white/95 mt-0.5 [overflow-wrap:anywhere]">
                    {invoice.toAccountNumber}
                  </p>
                )}
              </div>
            </div>

            {/* Line Items Table */}
            <div className="px-5 sm:px-10 pt-7 pb-10 sm:pb-14 min-h-[180px] sm:min-h-[220px]">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#0D8BA0]">
                    <th className="pb-3 w-10 sm:w-14 text-center font-bold">NO</th>
                    <th className="pb-3 w-24 sm:w-32 text-center font-bold">AMOUNT</th>
                    <th className="pb-3 pl-2 sm:pl-5 font-bold">DESCRIPTION</th>
                  </tr>
                </thead>
                <tbody className="text-xs sm:text-sm font-medium text-[#0D8BA0] tabular-nums">
                  {invoice.items.map((item) => (
                    <tr key={`${item.no}-${item.description}`}>
                      <td className="py-2 text-center align-top">{item.no}</td>
                      <td
                        className={`py-2 text-center align-top break-words ${
                          item.amount < 0 ? 'text-emerald-600' : ''
                        }`}
                      >
                        {item.amount < 0
                          ? `-${formatMyrAmount(Math.abs(item.amount), currency)}`
                          : formatMyrAmount(item.amount, currency)}
                      </td>
                      <td className="py-2 pl-2 sm:pl-5 align-top uppercase tracking-tight [overflow-wrap:anywhere]">
                        {item.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Divider ◆───────◆ */}
            <div className="px-5 sm:px-10">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-[#12A5BC] rotate-45 shrink-0" />
                <div className="h-[1.5px] flex-1 bg-[#12A5BC]" />
                <div className="w-2 h-2 bg-[#12A5BC] rotate-45 shrink-0" />
              </div>
            </div>

            {/* Total Amount + Transaction ID + QR */}
            <div className="px-5 sm:px-10 pt-5 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#0D8BA0]">
                  TOTAL AMOUNT
                </p>
                <p className="text-3xl sm:text-[42px] font-normal tracking-tight text-[#12A5BC] leading-tight mt-1 tabular-nums break-words">
                  {formatMyrAmount(invoice.totalAmount, currency)}
                </p>
              </div>

              <div className="flex items-start justify-between sm:justify-end gap-4 min-w-0">
                <div className="sm:text-right min-w-0">
                  <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#0D8BA0]">
                    TRANSACTION ID
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-[#0D8BA0] font-mono-tabular mt-0.5 [overflow-wrap:anywhere]">
                    {invoice.transactionId}
                  </p>
                </div>

                <TealQrMatrix payload={qrPayload} />
              </div>
            </div>

            {/* Footer Note + Collaboration Crest */}
            <div className="px-5 sm:px-10 pb-6 sm:pb-8 pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <p className="text-[11px] font-medium text-[#0D8BA0] [overflow-wrap:anywhere] max-w-md">
                {invoice.note || 'Note: This invoice is computer generated and no signature required.'}
              </p>

              <div className="shrink-0 space-y-1">
                <p className="text-[10px] font-semibold text-slate-700">Collaboration with:</p>
                <img
                  src="/assets/aistudio/image_5d3299d3.png"
                  alt="International Islamic University Malaysia"
                  className="h-11 sm:h-12 w-auto object-contain"
                />
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
};
