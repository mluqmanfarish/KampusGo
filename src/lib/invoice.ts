import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import type { Cafe, FoodOrder, ParcelJob, WalletTransaction } from '../types';

export interface InvoiceLineItem {
  no: number;
  amount: number;
  description: string;
}

export interface InvoiceData {
  transactionId: string;
  timestampIso: string;
  fromLabel: string;
  fromSublabel?: string;
  toLabel: string;
  toAccountNumber?: string;
  items: InvoiceLineItem[];
  totalAmount: number;
  currency?: string;
  note?: string;
}

const CAFE_ACCOUNT_NUMBERS: Record<string, string> = {
  'cafe-rbsb': '082006606660066',
  'cafe-biruni': '082006608841209',
  'cafe-mahallah-ali': '082006605519402',
  'cafe-zahrawi': '082006603318744',
  'cafe-kiosk-h': '082006609912305',
};

const PAGE_WIDTH = 1200;
const PAGE_HEIGHT = 1697; // A4 aspect ratio (1 : 1.4142)
const PAGE_SCALE = 1.5; // 1800 x 2545 px per A4 sheet
const SUMMARY_TOP_Y = 1286;
const ITEMS_MAX_Y_BEFORE_SUMMARY = 1246;
const ITEMS_MAX_Y_CONTINUE = 1545;

export function getCafeAccountNumber(cafeId?: string): string {
  if (!cafeId) return '082006606660066';
  return CAFE_ACCOUNT_NUMBERS[cafeId] || '082006606660066';
}

export function formatInvoiceTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '19.37, 28/11/2026';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${hh}.${mm}, ${dd}/${mo}/${yyyy}`;
}

export function formatMyrAmount(amount: number, currency = 'MYR'): string {
  const abs = Math.abs(amount);
  const formatted = Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
  return `${currency} ${formatted}`;
}

export function buildWithdrawalInvoice(
  transactionId: string,
  amount: number,
  cafe: Cafe,
  timestampIso: string
): InvoiceData {
  return {
    transactionId,
    timestampIso,
    fromLabel: 'KAMPUSGO-WALLET',
    toLabel: cafe.name.toUpperCase(),
    toAccountNumber: getCafeAccountNumber(cafe.id),
    items: [
      {
        no: 1,
        amount: Math.abs(amount),
        description: 'KAMPUSGO WITHDRAWAL',
      },
    ],
    totalAmount: Math.abs(amount),
    currency: 'MYR',
    note: 'Note: This invoice is computer generated and no signature required.',
  };
}

export function buildTransactionInvoice(
  tx: WalletTransaction,
  cafe?: Cafe
): InvoiceData {
  if (tx.category === 'withdrawal' && cafe) {
    return buildWithdrawalInvoice(tx.id, Math.abs(tx.amount), cafe, tx.timestamp);
  }

  const isStudent = tx.ownerType === 'student';

  return {
    transactionId: tx.id,
    timestampIso: tx.timestamp,
    fromLabel: isStudent ? 'KAMPUSGO-DISPATCH' : 'KAMPUSGO-ESCROW',
    toLabel: cafe ? cafe.name.toUpperCase() : 'STUDENT COURIER WALLET',
    toAccountNumber: cafe ? getCafeAccountNumber(cafe.id) : 'KG-STU-241098',
    items: [
      {
        no: 1,
        amount: Math.abs(tx.amount),
        description: tx.title.toUpperCase(),
      },
    ],
    totalAmount: Math.abs(tx.amount),
    currency: 'MYR',
    note: 'Note: This invoice is computer generated and no signature required.',
  };
}

export function buildOrderInvoice(order: FoodOrder, cafe?: Cafe): InvoiceData {
  const items: InvoiceLineItem[] = order.items.map((item, idx) => ({
    no: idx + 1,
    amount: Number((item.price * item.quantity).toFixed(2)),
    description: `${item.name.toUpperCase()} × ${item.quantity}`,
  }));

  if (order.deliveryFee + order.tip > 0) {
    items.push({
      no: items.length + 1,
      amount: Number((order.deliveryFee + order.tip).toFixed(2)),
      description: 'COURIER DELIVERY & TIP',
    });
  }

  if (order.discountAmount && order.discountAmount > 0) {
    items.push({
      no: items.length + 1,
      amount: -Number(order.discountAmount.toFixed(2)),
      description: `VOUCHER DISCOUNT (${order.voucherCode || 'PROMO'})`,
    });
  }

  return {
    transactionId: order.id,
    timestampIso: order.createdAt,
    fromLabel: `${order.customerName.toUpperCase()} · ${order.paymentMethod.toUpperCase()}`,
    fromSublabel: order.dropoffLabel,
    toLabel: (cafe?.name || order.cafeName).toUpperCase(),
    toAccountNumber: getCafeAccountNumber(order.cafeId),
    items,
    totalAmount: order.total,
    currency: 'MYR',
    note: 'Note: This invoice is computer generated and no signature required.',
  };
}

export function buildParcelInvoice(parcel: ParcelJob): InvoiceData {
  return {
    transactionId: parcel.trackingCode,
    timestampIso: parcel.createdAt,
    fromLabel: parcel.requesterName.toUpperCase(),
    fromSublabel: parcel.dropoffLabel,
    toLabel: `CAMPUS PARCEL HUB · ${parcel.lockerBay.toUpperCase()}`,
    toAccountNumber: parcel.id,
    items: [
      {
        no: 1,
        amount: parcel.bounty,
        description: `${parcel.carrier.toUpperCase()} (${parcel.size.toUpperCase()})`,
      },
    ],
    totalAmount: parcel.bounty,
    currency: 'MYR',
    note: 'Note: This invoice is computer generated and no signature required.',
  };
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number
): string[] {
  const clean = (rawText || '').trim();
  if (!clean) return [''];

  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }

    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = '';
        }
        // Break oversized unbroken tokens so they never clip off canvas edge
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          let chunk = '';
          for (const ch of word) {
            const nextChunk = chunk + ch;
            if (ctx.measureText(nextChunk).width <= maxWidth) {
              chunk = nextChunk;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines.length > 0 ? lines : [''];
}

interface MeasuredBanner {
  fromLines: string[];
  subLines: string[];
  toLines: string[];
  acctLines: string[];
  bannerY: number;
  midLineY: number;
  bannerH: number;
}

function measureBanner(ctx: CanvasRenderingContext2D, invoice: InvoiceData): MeasuredBanner {
  const maxContentW = PAGE_WIDTH - 144;
  ctx.font = '700 36px Inter, sans-serif';
  const fromLines = wrapCanvasText(ctx, invoice.fromLabel, maxContentW);
  ctx.font = '500 22px Inter, sans-serif';
  const subLines = invoice.fromSublabel
    ? wrapCanvasText(ctx, invoice.fromSublabel, maxContentW)
    : [];

  ctx.font = '700 36px Inter, sans-serif';
  const toLines = wrapCanvasText(ctx, invoice.toLabel, maxContentW);
  ctx.font = '500 30px Inter, sans-serif';
  const acctLines = invoice.toAccountNumber
    ? wrapCanvasText(ctx, invoice.toAccountNumber, maxContentW)
    : [];

  const fromBlockH =
    46 +
    28 +
    fromLines.length * 44 +
    (subLines.length > 0 ? 6 + subLines.length * 30 : 0) +
    32;
  const toBlockH =
    48 +
    28 +
    toLines.length * 44 +
    (acctLines.length > 0 ? 10 + acctLines.length * 38 : 0) +
    36;

  const bannerY = 360;
  const midLineY = bannerY + fromBlockH;
  const bannerH = fromBlockH + toBlockH;

  return {
    fromLines,
    subLines,
    toLines,
    acctLines,
    bannerY,
    midLineY,
    bannerH,
  };
}

interface MeasuredItemRow {
  item: InvoiceLineItem;
  amountLines: string[];
  descLines: string[];
  height: number;
}

function measureItemRows(
  ctx: CanvasRenderingContext2D,
  invoice: InvoiceData
): MeasuredItemRow[] {
  const currency = invoice.currency || 'MYR';
  ctx.font = '500 22px Inter, sans-serif';

  return invoice.items.map((item) => {
    const amtText =
      item.amount < 0
        ? `-${formatMyrAmount(Math.abs(item.amount), currency)}`
        : formatMyrAmount(item.amount, currency);
    const amountLines = wrapCanvasText(ctx, amtText, 210);
    const descLines = wrapCanvasText(ctx, item.description, 648);
    const maxLineCount = Math.max(1, amountLines.length, descLines.length);
    const height = Math.max(46, maxLineCount * 32 + 16);
    return {
      item,
      amountLines,
      descLines,
      height,
    };
  });
}

interface InvoicePagePlan {
  pageIndex: number;
  startTableY: number;
  rows: MeasuredItemRow[];
  includeSummary: boolean;
}

function buildInvoicePagePlans(
  measuredRows: MeasuredItemRow[],
  firstPageTableY: number
): InvoicePagePlan[] {
  const pages: InvoicePagePlan[] = [];
  let cursorIdx = 0;
  let pageIndex = 0;

  // Always create at least Page 1
  while (cursorIdx < measuredRows.length || pageIndex === 0) {
    const startTableY = pageIndex === 0 ? firstPageTableY : 264;
    const rowsStartY = startTableY + 48;
    let y = rowsStartY;
    const pageRows: MeasuredItemRow[] = [];

    while (cursorIdx < measuredRows.length) {
      const candidate = measuredRows[cursorIdx];
      // Allow filling up to ITEMS_MAX_Y_CONTINUE if overflowing, or enforce room for summary if it's the last batch
      const isLastRemaining = cursorIdx === measuredRows.length - 1;
      const maxAllowedY = isLastRemaining ? ITEMS_MAX_Y_CONTINUE : ITEMS_MAX_Y_CONTINUE;
      if (pageRows.length > 0 && y + candidate.height > maxAllowedY) {
        break;
      }
      pageRows.push(candidate);
      y += candidate.height;
      cursorIdx += 1;
    }

    const allRowsPlaced = cursorIdx >= measuredRows.length;
    const fitsSummaryHere = allRowsPlaced && y <= ITEMS_MAX_Y_BEFORE_SUMMARY;

    pages.push({
      pageIndex,
      startTableY,
      rows: pageRows,
      includeSummary: fitsSummaryHere,
    });

    pageIndex += 1;
    if (allRowsPlaced) {
      if (!fitsSummaryHere) {
        // Items ended cleanly on the previous page, but below summary threshold — place Summary & QR on its own clean A4 page
        pages.push({
          pageIndex,
          startTableY: 264,
          rows: [],
          includeSummary: true,
        });
      }
      break;
    }
  }

  return pages;
}

export function estimateInvoicePageCount(invoice: InvoiceData): number {
  if (typeof document === 'undefined') {
    return invoice.items.length > 8 ? Math.ceil((invoice.items.length - 8) / 22) + 1 : 1;
  }
  const scratch = document.createElement('canvas');
  const ctx = scratch.getContext('2d');
  if (!ctx) return 1;
  const banner = measureBanner(ctx, invoice);
  const measuredRows = measureItemRows(ctx, invoice);
  const firstTableY = banner.bannerY + banner.bannerH + 64;
  return buildInvoicePagePlans(measuredRows, firstTableY).length;
}

function drawTableHeader(ctx: CanvasRenderingContext2D, tableY: number) {
  ctx.fillStyle = '#0D8BA0';
  ctx.font = '700 21px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NO', 120, tableY);
  ctx.fillText('AMOUNT', 312, tableY);
  ctx.textAlign = 'left';
  ctx.fillText('DESCRIPTION', 480, tableY);
}

function drawTableRows(
  ctx: CanvasRenderingContext2D,
  rows: MeasuredItemRow[],
  startY: number
) {
  let y = startY;
  ctx.font = '500 22px Inter, sans-serif';

  for (const row of rows) {
    ctx.fillStyle = row.item.amount < 0 ? '#059669' : '#0D8BA0';
    ctx.textAlign = 'center';
    ctx.fillText(String(row.item.no), 120, y);

    row.amountLines.forEach((line, idx) => {
      ctx.fillText(line, 312, y + idx * 32);
    });

    ctx.textAlign = 'left';
    row.descLines.forEach((line, idx) => {
      ctx.fillText(line, 480, y + idx * 32);
    });

    y += row.height;
  }
}

export async function renderInvoicePages(invoice: InvoiceData): Promise<HTMLCanvasElement[]> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors
    }
  }

  // Measure layout using a scratch context first so pagination is exact
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Unable to initialize canvas graphics context.');
  }

  const banner = measureBanner(mCtx, invoice);
  const measuredRows = measureItemRows(mCtx, invoice);
  const firstPageTableY = banner.bannerY + banner.bannerH + 64;
  const pagePlans = buildInvoicePagePlans(measuredRows, firstPageTableY);
  const totalPages = pagePlans.length;

  const [logoImg, iiumImg] = await Promise.all([
    loadImg('/assets/aistudio/output-smallpngtools__1__073ff4b4.png'),
    loadImg('/assets/aistudio/image_5d3299d3.png'),
  ]);

  const qrPayload = JSON.stringify({
    app: 'KampusGo',
    txId: invoice.transactionId,
    amount: `${invoice.currency || 'MYR'} ${invoice.totalAmount.toFixed(2)}`,
    from: invoice.fromLabel,
    to: invoice.toLabel,
    account: invoice.toAccountNumber,
    timestamp: formatInvoiceTimestamp(invoice.timestampIso),
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 196,
    margin: 0,
    color: { dark: '#0D8BA0', light: '#FFFFFF' },
  });
  const qrImg = await loadImg(qrDataUrl);

  const renderedCanvases: HTMLCanvasElement[] = [];

  for (const plan of pagePlans) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(PAGE_WIDTH * PAGE_SCALE);
    canvas.height = Math.round(PAGE_HEIGHT * PAGE_SCALE);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to initialize canvas graphics context.');
    }
    ctx.scale(PAGE_SCALE, PAGE_SCALE);

    // White A4 backdrop
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

    // Top-right KampusGo logo
    if (logoImg) {
      const targetH = plan.pageIndex === 0 ? 102 : 76;
      const targetW = (logoImg.width / Math.max(1, logoImg.height)) * targetH;
      ctx.drawImage(logoImg, PAGE_WIDTH - 72 - targetW, plan.pageIndex === 0 ? 52 : 44, targetW, targetH);
    } else {
      ctx.fillStyle = '#12A5BC';
      ctx.font = plan.pageIndex === 0 ? '800 52px Inter, sans-serif' : '800 38px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('KampusGo', PAGE_WIDTH - 72, plan.pageIndex === 0 ? 122 : 96);
    }

    if (plan.pageIndex === 0) {
      // Full Page 1 Header + FROM / TO Banner
      ctx.textAlign = 'left';
      ctx.fillStyle = '#12A5BC';
      ctx.font = '400 72px Inter, sans-serif';
      ctx.fillText('INVOICE', 72, 290);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0D8BA0';
      ctx.font = '700 21px Inter, sans-serif';
      ctx.fillText('TRANSACTION TIMESTAMP', PAGE_WIDTH - 72, 258);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'italic 500 27px Inter, sans-serif';
      ctx.fillText(formatInvoiceTimestamp(invoice.timestampIso), PAGE_WIDTH - 72, 302);

      // Teal gradient banner sized dynamically to wrapped text
      const grad = ctx.createLinearGradient(0, banner.bannerY, PAGE_WIDTH, banner.bannerY + banner.bannerH);
      grad.addColorStop(0, '#00778F');
      grad.addColorStop(0.55, '#12A5BC');
      grad.addColorStop(1, '#00566B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, banner.bannerY, PAGE_WIDTH, banner.bannerH);

      // FROM
      let cursorY = banner.bannerY + 62;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '500 21px Inter, sans-serif';
      ctx.fillText('FROM', 72, cursorY);
      cursorY += 46;

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 36px Inter, sans-serif';
      for (const line of banner.fromLines) {
        ctx.fillText(line, 72, cursorY);
        cursorY += 44;
      }

      if (banner.subLines.length > 0) {
        cursorY += 2;
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.font = '500 22px Inter, sans-serif';
        for (const line of banner.subLines) {
          ctx.fillText(line, 72, cursorY);
          cursorY += 30;
        }
      }

      // Divider line + diamond
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, banner.midLineY);
      ctx.lineTo(PAGE_WIDTH - 68, banner.midLineY);
      ctx.stroke();
      drawDiamond(ctx, PAGE_WIDTH - 68, banner.midLineY, 9, '#FFFFFF');

      // TO
      let toY = banner.midLineY + 64;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '500 21px Inter, sans-serif';
      ctx.fillText('TO', 72, toY);
      toY += 46;

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 36px Inter, sans-serif';
      for (const line of banner.toLines) {
        ctx.fillText(line, 72, toY);
        toY += 44;
      }

      if (banner.acctLines.length > 0) {
        toY += 4;
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.font = '500 30px Inter, sans-serif';
        for (const line of banner.acctLines) {
          ctx.fillText(line, 72, toY);
          toY += 38;
        }
      }
    } else {
      // Continuation page compact header
      ctx.textAlign = 'left';
      ctx.fillStyle = '#12A5BC';
      ctx.font = '600 38px Inter, sans-serif';
      ctx.fillText('INVOICE', 72, 98);

      ctx.fillStyle = '#0D8BA0';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText(
        `PAGE ${plan.pageIndex + 1} OF ${totalPages}  ·  TX ${invoice.transactionId}`,
        72,
        136
      );

      ctx.strokeStyle = '#12A5BC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(72, 174);
      ctx.lineTo(PAGE_WIDTH - 72, 174);
      ctx.stroke();
    }

    // Draw line items if present on this page
    if (plan.rows.length > 0) {
      drawTableHeader(ctx, plan.startTableY);
      drawTableRows(ctx, plan.rows, plan.startTableY + 52);
    } else if (plan.includeSummary) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0D8BA0';
      ctx.font = '600 24px Inter, sans-serif';
      ctx.fillText('SUMMARY & VERIFICATION', 72, 260);
      ctx.fillStyle = '#475569';
      ctx.font = '500 21px Inter, sans-serif';
      ctx.fillText(
        `All ${invoice.items.length} line items listed on preceding page(s).`,
        72,
        304
      );
    }

    if (plan.includeSummary) {
      // Bottom rule with diamonds
      ctx.strokeStyle = '#12A5BC';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(56, SUMMARY_TOP_Y);
      ctx.lineTo(PAGE_WIDTH - 56, SUMMARY_TOP_Y);
      ctx.stroke();
      drawDiamond(ctx, 56, SUMMARY_TOP_Y, 8, '#12A5BC');
      drawDiamond(ctx, PAGE_WIDTH - 56, SUMMARY_TOP_Y, 8, '#12A5BC');

      // TOTAL AMOUNT
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0D8BA0';
      ctx.font = '700 24px Inter, sans-serif';
      ctx.fillText('TOTAL AMOUNT', 72, SUMMARY_TOP_Y + 72);

      const totalStr = formatMyrAmount(invoice.totalAmount, invoice.currency);
      ctx.fillStyle = '#12A5BC';
      ctx.font = totalStr.length > 13 ? '400 58px Inter, sans-serif' : '400 72px Inter, sans-serif';
      ctx.fillText(totalStr, 72, SUMMARY_TOP_Y + 166);

      // QR Code + wrapped TRANSACTION ID
      if (qrImg) {
        ctx.drawImage(qrImg, PAGE_WIDTH - 72 - 144, SUMMARY_TOP_Y + 34, 144, 144);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0D8BA0';
      ctx.font = '700 22px Inter, sans-serif';
      ctx.fillText('TRANSACTION ID', PAGE_WIDTH - 238, SUMMARY_TOP_Y + 64);

      ctx.font = '500 23px Inter, sans-serif';
      const txIdLines = wrapCanvasText(ctx, invoice.transactionId, 340);
      txIdLines.slice(0, 2).forEach((line, idx) => {
        ctx.fillText(line, PAGE_WIDTH - 238, SUMMARY_TOP_Y + 100 + idx * 30);
      });

      // Footer note wrapped safely so it never overlaps the IIUM crest
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0D8BA0';
      ctx.font = '500 20px Inter, sans-serif';
      const noteText =
        invoice.note || 'Note: This invoice is computer generated and no signature required.';
      const noteLines = wrapCanvasText(ctx, noteText, 640);
      noteLines.slice(0, 3).forEach((line, idx) => {
        ctx.fillText(line, 72, 1554 + idx * 28);
      });

      if (totalPages > 1) {
        ctx.fillStyle = '#64748B';
        ctx.font = '500 18px Inter, sans-serif';
        ctx.fillText(`Page ${plan.pageIndex + 1} of ${totalPages}`, 72, 1638);
      }

      if (iiumImg) {
        const targetH = 92;
        const targetW = (iiumImg.width / Math.max(1, iiumImg.height)) * targetH;
        const colX = PAGE_WIDTH - 72 - targetW;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#1E293B';
        ctx.font = '600 18px Inter, sans-serif';
        ctx.fillText('Collaboration with:', colX, 1495);
        ctx.drawImage(iiumImg, colX, 1508, targetW, targetH);
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.font = '600 18px Inter, sans-serif';
        ctx.fillText('Collaboration with:', PAGE_WIDTH - 380, 1510);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 17px Inter, sans-serif';
        ctx.fillText('INTERNATIONAL ISLAMIC UNIVERSITY MALAYSIA', PAGE_WIDTH - 380, 1554);

        ctx.fillStyle = '#0D8BA0';
        ctx.font = '600 14px Inter, sans-serif';
        ctx.fillText('Garden of Knowledge and Virtue', PAGE_WIDTH - 380, 1578);
      }
    } else {
      // Continuation page footer
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(72, 1590);
      ctx.lineTo(PAGE_WIDTH - 72, 1590);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748B';
      ctx.font = '500 20px Inter, sans-serif';
      ctx.fillText(`KampusGo Official Receipt · ${invoice.transactionId}`, 72, 1634);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0D8BA0';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText(`Continued on Page ${plan.pageIndex + 2} of ${totalPages}`, PAGE_WIDTH - 72, 1634);
    }

    renderedCanvases.push(canvas);
  }

  return renderedCanvases;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadInvoicePng(invoice: InvoiceData): Promise<void> {
  const pages = await renderInvoicePages(invoice);
  const filename = `KampusGo-Invoice-${invoice.transactionId}.png`;

  let targetCanvas: HTMLCanvasElement;
  if (pages.length === 1) {
    targetCanvas = pages[0];
  } else {
    // Stitch multi-page A4 sheets vertically with clean page separators so no items/pages are lost
    const dividerPx = 28;
    const rawW = pages[0].width;
    const rawH = pages[0].height;
    const maxSafeCanvasHeight = 30000;
    const rawTotalH = pages.length * rawH + (pages.length - 1) * dividerPx;
    const downscale = rawTotalH > maxSafeCanvasHeight ? maxSafeCanvasHeight / rawTotalH : 1;

    const stitched = document.createElement('canvas');
    stitched.width = Math.round(rawW * downscale);
    stitched.height = Math.round(rawTotalH * downscale);
    const sCtx = stitched.getContext('2d');
    if (!sCtx) {
      throw new Error('Unable to stitch multi-page PNG invoice.');
    }

    sCtx.fillStyle = '#CBD5E1';
    sCtx.fillRect(0, 0, stitched.width, stitched.height);

    let yOffset = 0;
    for (const page of pages) {
      const drawW = Math.round(page.width * downscale);
      const drawH = Math.round(page.height * downscale);
      sCtx.drawImage(page, 0, yOffset, drawW, drawH);
      yOffset += drawH + Math.round(dividerPx * downscale);
    }
    targetCanvas = stitched;
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    targetCanvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (blob) {
    triggerBlobDownload(blob, filename);
    return;
  }
  const link = document.createElement('a');
  link.download = filename;
  link.href = targetCanvas.toDataURL('image/png');
  link.click();
}

export async function downloadInvoicePdf(invoice: InvoiceData): Promise<void> {
  const pages = await renderInvoicePages(invoice);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pages.forEach((canvas, idx) => {
    if (idx > 0) {
      pdf.addPage('a4', 'portrait');
    }
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  const pdfBlob = pdf.output('blob');
  triggerBlobDownload(pdfBlob, `KampusGo-Invoice-${invoice.transactionId}.pdf`);
}
