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

  const isOrderIncome = tx.category === 'order_income';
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
    note: isOrderIncome
      ? 'Note: This invoice is computer generated and no signature required.'
      : 'Note: This invoice is computer generated and no signature required.',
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

async function renderInvoiceCanvas(invoice: InvoiceData): Promise<HTMLCanvasElement> {
  const logicalWidth = 1200;
  const logicalHeight = 1697; // A4 aspect ratio
  const scale = 1.5; // 1800 x 2545 high-DPI crisp A4 output
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(logicalWidth * scale);
  canvas.height = Math.round(logicalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize canvas graphics context.');
  }

  ctx.scale(scale, scale);
  const width = logicalWidth;
  const height = logicalHeight;

  // Wait for Inter font if available so canvas typography matches preview
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors
    }
  }

  // White A4 backdrop
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Top-right KampusGo logo
  const logoImg = await loadImg('/assets/aistudio/output-smallpngtools__1__073ff4b4.png');
  if (logoImg) {
    const targetH = 104;
    const targetW = (logoImg.width / Math.max(1, logoImg.height)) * targetH;
    ctx.drawImage(logoImg, width - 72 - targetW, 52, targetW, targetH);
  } else {
    ctx.fillStyle = '#12A5BC';
    ctx.font = '800 54px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('KampusGo', width - 72, 124);
  }

  // INVOICE title + timestamp row
  ctx.textAlign = 'left';
  ctx.fillStyle = '#12A5BC';
  ctx.font = '400 72px Inter, sans-serif';
  ctx.fillText('INVOICE', 72, 292);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0D8BA0';
  ctx.font = '700 21px Inter, sans-serif';
  ctx.fillText('TRANSACTION TIMESTAMP', width - 72, 260);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'italic 500 28px Inter, sans-serif';
  ctx.fillText(formatInvoiceTimestamp(invoice.timestampIso), width - 72, 304);

  // Teal gradient banner
  const bannerY = 368;
  const bannerH = 446;
  const grad = ctx.createLinearGradient(0, bannerY, width, bannerY + bannerH);
  grad.addColorStop(0, '#00778F');
  grad.addColorStop(0.55, '#12A5BC');
  grad.addColorStop(1, '#00566B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, bannerY, width, bannerH);

  // FROM
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText('FROM', 72, bannerY + 66);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px Inter, sans-serif';
  ctx.fillText(invoice.fromLabel, 72, bannerY + 122);

  if (invoice.fromSublabel) {
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = '500 23px Inter, sans-serif';
    ctx.fillText(invoice.fromSublabel, 72, bannerY + 158);
  }

  // White divider + right diamond
  const midLineY = bannerY + 194;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, midLineY);
  ctx.lineTo(width - 68, midLineY);
  ctx.stroke();
  drawDiamond(ctx, width - 68, midLineY, 9, '#FFFFFF');

  // TO
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText('TO', 72, midLineY + 68);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px Inter, sans-serif';
  ctx.fillText(invoice.toLabel, 72, midLineY + 126);

  if (invoice.toAccountNumber) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '500 32px Inter, sans-serif';
    ctx.fillText(invoice.toAccountNumber, 72, midLineY + 178);
  }

  // Items Table Header
  const tableY = bannerY + bannerH + 74;
  ctx.fillStyle = '#0D8BA0';
  ctx.font = '700 22px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NO', 152, tableY);
  ctx.fillText('AMOUNT', 392, tableY);
  ctx.textAlign = 'left';
  ctx.fillText('DESCRIPTION', 640, tableY);

  // Items rows
  const maxRows = Math.min(invoice.items.length, 8);
  ctx.font = '500 23px Inter, sans-serif';
  for (let i = 0; i < maxRows; i++) {
    const row = invoice.items[i];
    const rowY = tableY + 58 + i * 48;
    ctx.fillStyle = row.amount < 0 ? '#059669' : '#0D8BA0';
    ctx.textAlign = 'center';
    ctx.fillText(String(row.no), 152, rowY);
    const amtText =
      row.amount < 0
        ? `-${formatMyrAmount(Math.abs(row.amount), invoice.currency)}`
        : formatMyrAmount(row.amount, invoice.currency);
    ctx.fillText(amtText, 392, rowY);
    ctx.textAlign = 'left';
    ctx.fillText(row.description.slice(0, 34), 640, rowY);
  }

  // Bottom rule with diamonds
  const bottomRuleY = 1286;
  ctx.strokeStyle = '#12A5BC';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(56, bottomRuleY);
  ctx.lineTo(width - 56, bottomRuleY);
  ctx.stroke();
  drawDiamond(ctx, 56, bottomRuleY, 8, '#12A5BC');
  drawDiamond(ctx, width - 56, bottomRuleY, 8, '#12A5BC');

  // TOTAL AMOUNT
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0D8BA0';
  ctx.font = '700 24px Inter, sans-serif';
  ctx.fillText('TOTAL AMOUNT', 72, bottomRuleY + 72);

  ctx.fillStyle = '#12A5BC';
  ctx.font = '400 74px Inter, sans-serif';
  ctx.fillText(
    formatMyrAmount(invoice.totalAmount, invoice.currency),
    72,
    bottomRuleY + 168
  );

  // QR Code + TRANSACTION ID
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
    width: 170,
    margin: 0,
    color: { dark: '#0D8BA0', light: '#FFFFFF' },
  });
  const qrImg = await loadImg(qrDataUrl);
  if (qrImg) {
    ctx.drawImage(qrImg, width - 72 - 144, bottomRuleY + 34, 144, 144);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0D8BA0';
  ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText('TRANSACTION ID', width - 238, bottomRuleY + 64);

  ctx.font = '500 24px Inter, sans-serif';
  ctx.fillText(invoice.transactionId, width - 238, bottomRuleY + 100);

  // Footer note & IIUM collaboration
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0D8BA0';
  ctx.font = '500 20px Inter, sans-serif';
  ctx.fillText(
    invoice.note || 'Note: This invoice is computer generated and no signature required.',
    72,
    1580
  );

  const iiumImg = await loadImg('/assets/aistudio/image_5d3299d3.png');
  if (iiumImg) {
    const targetH = 92;
    const targetW = (iiumImg.width / Math.max(1, iiumImg.height)) * targetH;
    const colX = width - 72 - targetW;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E293B';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText('Collaboration with:', colX, 1495);
    ctx.drawImage(iiumImg, colX, 1508, targetW, targetH);
  } else {
    ctx.fillStyle = '#1E293B';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText('Collaboration with:', width - 380, 1510);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 17px Inter, sans-serif';
    ctx.fillText('INTERNATIONAL ISLAMIC UNIVERSITY MALAYSIA', width - 380, 1554);

    ctx.fillStyle = '#0D8BA0';
    ctx.font = '600 14px Inter, sans-serif';
    ctx.fillText('Garden of Knowledge and Virtue', width - 380, 1578);
  }

  return canvas;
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
  const canvas = await renderInvoiceCanvas(invoice);
  const filename = `KampusGo-Invoice-${invoice.transactionId}.png`;
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (blob) {
    triggerBlobDownload(blob, filename);
    return;
  }
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function downloadInvoicePdf(invoice: InvoiceData): Promise<void> {
  const canvas = await renderInvoiceCanvas(invoice);
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  const pdfBlob = pdf.output('blob');
  triggerBlobDownload(pdfBlob, `KampusGo-Invoice-${invoice.transactionId}.pdf`);
}
