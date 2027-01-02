import type { Booking, Payment, PaymentStatus } from '../types/hospitality';

export function calculateNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diffMs = end.getTime() - start.getTime();
  return diffMs > 0 ? Math.round(diffMs / 86400000) : 0;
}

export function isWeekendNight(isoDate: string): boolean {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return false;
  const day = dt.getUTCDay();
  // Friday (5) and Saturday (6) nights are standard weekend tariff nights
  return day === 5 || day === 6;
}

export function generateEnquiryReference(year: number = new Date().getFullYear()): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      suffix += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `C4E-${year}-${suffix}`;
}

export function formatBookingRef(sequence: number, year: number = new Date().getFullYear()): string {
  const safeSeq = Math.max(1, Math.floor(sequence));
  return `C4H-${year}-${String(safeSeq).padStart(4, '0')}`;
}

export function getNextBookingSequence(existingRefs: string[], year: number = new Date().getFullYear()): number {
  const prefix = `C4H-${year}-`;
  let maxSeq = 0;
  for (const ref of existingRefs) {
    if (ref.startsWith(prefix)) {
      const parsed = Number.parseInt(ref.slice(prefix.length), 10);
      if (!Number.isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return maxSeq + 1;
}

export function calculatePaymentSummary(
  totalAmount: number,
  payments: Pick<Payment, 'amount' | 'paymentType'>[],
): {
  totalPaid: number;
  totalRefunded: number;
  netReceived: number;
  balanceAmount: number;
  paymentStatus: PaymentStatus;
} {
  let totalPaid = 0;
  let totalRefunded = 0;
  for (const p of payments) {
    const amount = Number.isFinite(p.amount) ? Math.max(0, p.amount) : 0;
    if (p.paymentType === 'Refund') {
      totalRefunded += amount;
    } else {
      totalPaid += amount;
    }
  }
  const netReceived = Math.max(0, Math.round((totalPaid - totalRefunded) * 100) / 100);
  const safeTotal = Math.max(0, Number.isFinite(totalAmount) ? totalAmount : 0);
  const balanceAmount = Math.round((safeTotal - netReceived) * 100) / 100;

  let paymentStatus: PaymentStatus = 'Unpaid';
  if (totalRefunded > 0 && netReceived === 0) {
    paymentStatus = 'Refunded';
  } else if (safeTotal > 0 && netReceived >= safeTotal) {
    paymentStatus = 'Paid';
  } else if (netReceived > 0 && netReceived < safeTotal) {
    paymentStatus = 'Partially Paid';
  }
  return { totalPaid, totalRefunded, netReceived, balanceAmount, paymentStatus };
}

export interface RateCalculationInput {
  checkIn: string;
  checkOut: string;
  rooms: number;
  weekdayRate: number;
  weekendRate: number;
  extraBeds?: number;
  extraBedRate?: number;
  childrenWithBed?: number;
  childWithBedRate?: number;
  childrenWithoutBed?: number;
  childWithoutBedRate?: number;
  taxPercent: number;
}

export function calculateStayTariff(input: RateCalculationInput): {
  nights: number;
  weekdayNights: number;
  weekendNights: number;
  roomSubtotal: number;
  extrasSubtotal: number;
  taxAmount: number;
  grandTotal: number;
} {
  const nights = calculateNights(input.checkIn, input.checkOut);
  if (nights <= 0 || input.rooms <= 0) {
    return { nights: 0, weekdayNights: 0, weekendNights: 0, roomSubtotal: 0, extrasSubtotal: 0, taxAmount: 0, grandTotal: 0 };
  }
  let weekdayNights = 0;
  let weekendNights = 0;
  const start = new Date(`${input.checkIn}T00:00:00Z`);
  for (let i = 0; i < nights; i++) {
    const dt = new Date(start.getTime() + i * 86400000);
    const iso = dt.toISOString().slice(0, 10);
    if (isWeekendNight(iso)) weekendNights++;
    else weekdayNights++;
  }
  const roomSubtotal =
    (weekdayNights * input.weekdayRate + weekendNights * input.weekendRate) * input.rooms;
  const nightlyExtras =
    (input.extraBeds ?? 0) * (input.extraBedRate ?? 0) +
    (input.childrenWithBed ?? 0) * (input.childWithBedRate ?? 0) +
    (input.childrenWithoutBed ?? 0) * (input.childWithoutBedRate ?? 0);
  const extrasSubtotal = nightlyExtras * nights;
  const taxable = roomSubtotal + extrasSubtotal;
  const taxAmount = Math.round(taxable * (Math.max(0, input.taxPercent) / 100) * 100) / 100;
  const grandTotal = Math.round((taxable + taxAmount) * 100) / 100;
  return { nights, weekdayNights, weekendNights, roomSubtotal, extrasSubtotal, taxAmount, grandTotal };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validatePhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isConfiguredContactValue(raw: string | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return !trimmed.includes('[') && !trimmed.toLowerCase().includes('to be updated');
}

export function toTelHref(raw: string | undefined): string | null {
  if (!isConfiguredContactValue(raw) || !raw) return null;
  const cleaned = raw.trim().replace(/[^+\d]/g, '');
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return `tel:${cleaned}`;
}

export function isValidWhatsAppNumber(raw: string): boolean {
  if (!isConfiguredContactValue(raw)) return false;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function buildWhatsAppUrl(rawNumber: string, message: string): string | null {
  if (!isValidWhatsAppNumber(rawNumber)) return null;
  const digits = rawNumber.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  if (!Number.isFinite(amount)) return `${currency} 0`;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString('en-IN')}`;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
}

export function isSafeHttpUrl(url: string | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function computeDashboardMetrics(bookings: Booking[]) {
  const today = new Date().toISOString().slice(0, 10);
  const active = bookings.filter((b) => b.bookingStatus !== 'Cancelled');
  return {
    confirmed: bookings.filter((b) => b.bookingStatus === 'Confirmed').length,
    cancelled: bookings.filter((b) => b.bookingStatus === 'Cancelled').length,
    upcomingCheckIns: active.filter((b) => b.checkIn >= today).length,
    upcomingCheckOuts: active.filter((b) => b.checkOut >= today).length,
    totalBookingValue: active.reduce((sum, b) => sum + (b.totalAmount || 0), 0),
    outstandingPayments: active.reduce((sum, b) => sum + Math.max(0, b.balanceAmount || 0), 0),
  };
}
