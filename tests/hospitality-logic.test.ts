import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildWhatsAppUrl,
  calculateNights,
  calculatePaymentSummary,
  calculateStayTariff,
  formatBookingRef,
  getNextBookingSequence,
  isSafeHttpUrl,
  isWeekendNight,
  slugify,
} from '../src/utils/hospitality.ts';
import {
  contactMessageSchema,
  partnerEnquirySchema,
  reservationEnquirySchema,
  travelAgentApplicationSchema,
} from '../src/lib/validation.ts';

test('calculateNights computes exact UTC nights and rejects invalid ranges', () => {
  assert.equal(calculateNights('2027-03-10', '2027-03-14'), 4);
  assert.equal(calculateNights('2027-03-10', '2027-03-10'), 0);
  assert.equal(calculateNights('2027-03-14', '2027-03-10'), 0);
  assert.equal(calculateNights('', '2027-03-10'), 0);
});

test('isWeekendNight treats Friday and Saturday nights as weekend nights', () => {
  // 2027-03-05 is Friday, 2027-03-06 is Saturday, 2027-03-07 is Sunday
  assert.equal(isWeekendNight('2027-03-05'), true);
  assert.equal(isWeekendNight('2027-03-06'), true);
  assert.equal(isWeekendNight('2027-03-07'), false);
  assert.equal(isWeekendNight('2027-03-04'), false);
});

test('calculateStayTariff splits weekday/weekend nights, extra beds, and tax accurately', () => {
  const result = calculateStayTariff({
    checkIn: '2027-03-04', // Thu
    checkOut: '2027-03-07', // Sun -> Thu (wd), Fri (we), Sat (we)
    rooms: 2,
    weekdayRate: 4000,
    weekendRate: 5000,
    extraBeds: 1,
    extraBedRate: 1000,
    taxPercent: 12,
  });
  assert.equal(result.nights, 3);
  assert.equal(result.weekdayNights, 1);
  assert.equal(result.weekendNights, 2);
  // (1 * 4000 + 2 * 5000) * 2 = 28000
  assert.equal(result.roomSubtotal, 28000);
  // 1 * 1000 * 3 = 3000
  assert.equal(result.extrasSubtotal, 3000);
  // (28000 + 3000) * 0.12 = 3720
  assert.equal(result.taxAmount, 3720);
  assert.equal(result.grandTotal, 34720);
});

test('calculatePaymentSummary handles advance, partial, paid, refund, and over-refund clamp', () => {
  assert.deepEqual(calculatePaymentSummary(10000, []), {
    totalPaid: 0,
    totalRefunded: 0,
    netReceived: 0,
    balanceAmount: 10000,
    paymentStatus: 'Unpaid',
  });

  const partial = calculatePaymentSummary(10000, [{ amount: 3500, paymentType: 'Advance' }]);
  assert.equal(partial.netReceived, 3500);
  assert.equal(partial.balanceAmount, 6500);
  assert.equal(partial.paymentStatus, 'Partially Paid');

  const paid = calculatePaymentSummary(10000, [
    { amount: 3500, paymentType: 'Advance' },
    { amount: 6500, paymentType: 'Final Payment' },
  ]);
  assert.equal(paid.balanceAmount, 0);
  assert.equal(paid.paymentStatus, 'Paid');

  const refunded = calculatePaymentSummary(10000, [
    { amount: 3500, paymentType: 'Advance' },
    { amount: 5000, paymentType: 'Refund' },
  ]);
  assert.equal(refunded.netReceived, 0);
  assert.equal(refunded.balanceAmount, 10000);
  assert.equal(refunded.paymentStatus, 'Refunded');
});

test('booking ref sequencing increments cleanly by year', () => {
  assert.equal(getNextBookingSequence(['C4H-2027-0001', 'C4H-2027-0014', 'C4H-2026-0099'], 2027), 15);
  assert.equal(formatBookingRef(15, 2027), 'C4H-2027-0015');
  assert.equal(formatBookingRef(0, 2027), 'C4H-2027-0001');
});

test('URL and WhatsApp helpers block unsafe protocols and placeholders', () => {
  assert.equal(isSafeHttpUrl('https://c4hospitality.com/hotels/greenos-hotel'), true);
  assert.equal(isSafeHttpUrl('/hotels/greenos-hotel'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.equal(buildWhatsAppUrl('[To be updated]', 'hello'), null);
  assert.equal(
    buildWhatsAppUrl('+91 98765 43210', 'Hello C4'),
    'https://wa.me/919876543210?text=Hello%20C4',
  );
  assert.equal(slugify('Greenos Hotel – Gangtok!'), 'greenos-hotel-gangtok');
});

test('Zod validation schemas accept valid requests and reject invalid input', () => {
  const validEnquiry = reservationEnquirySchema.safeParse({
    customerName: 'Aarav Sharma',
    mobileNumber: '+91 9876543210',
    email: 'aarav@example.com',
    hotelId: '11111111-1111-1111-1111-111111111111',
    hotelName: 'Greenos Hotel',
    checkIn: '2027-05-01',
    checkOut: '2027-05-04',
    adults: 2,
    children: 1,
    rooms: 1,
  });
  assert.equal(validEnquiry.success, true);

  const badDates = reservationEnquirySchema.safeParse({
    customerName: 'Aarav Sharma',
    mobileNumber: '+91 9876543210',
    email: 'aarav@example.com',
    hotelId: '11111111-1111-1111-1111-111111111111',
    hotelName: 'Greenos Hotel',
    checkIn: '2027-05-04',
    checkOut: '2027-05-01',
    adults: 2,
    children: 0,
    rooms: 1,
  });
  assert.equal(badDates.success, false);

  assert.equal(
    partnerEnquirySchema.safeParse({
      propertyName: 'Himalayan View Retreat',
      location: 'Gangtok, Sikkim',
      ownerName: 'Priya Rai',
      phone: '+91 9811122233',
      email: 'owner@example.com',
    }).success,
    true,
  );

  assert.equal(
    travelAgentApplicationSchema.safeParse({
      agencyName: 'Eastern Peaks Travels',
      contactPerson: 'Rohan Lepcha',
      phone: '+91 9800011122',
      email: 'trade@example.com',
    }).success,
    true,
  );

  assert.equal(
    contactMessageSchema.safeParse({
      name: 'Guest',
      email: 'bad-email',
      subject: 'Question',
      message: 'Hello there',
    }).success,
    false,
  );
});

test('static security assertions verify hardened SQL migration, Edge Function, and db.ts', () => {
  const root = process.cwd();
  const migration05 = fs.readFileSync(
    path.join(root, 'supabase/migrations/20270101000005_atomic_workflows_and_security.sql'),
    'utf8',
  );
  const edgeFn = fs.readFileSync(
    path.join(root, 'supabase/functions/send-notification/index.ts'),
    'utf8',
  );
  const dbTs = fs.readFileSync(path.join(root, 'src/lib/db.ts'), 'utf8');
  const staffUi = fs.readFileSync(
    path.join(root, 'src/components/admin/ReportsStaffContentModules.tsx'),
    'utf8',
  );

  // Migration 05 drops legacy 15-arg overload, uses advisory lock, and revokes public/anon execution
  assert.match(migration05, /DROP FUNCTION IF EXISTS public\.confirm_booking_atomic/i);
  assert.match(migration05, /pg_advisory_xact_lock/);
  assert.match(migration05, /record_payment_atomic/);
  assert.match(migration05, /update_booking_status_atomic/);
  assert.match(migration05, /REVOKE ALL ON FUNCTION public\.confirm_booking_atomic[\s\S]*FROM PUBLIC, anon/i);
  assert.match(migration05, /REVOKE ALL ON TABLE public\.agent_authorized_rates FROM PUBLIC, anon/i);

  // Edge Function removes wildcard CORS and escapes HTML strictly
  assert.doesNotMatch(edgeFn, /'Access-Control-Allow-Origin': '\*'/);
  assert.match(edgeFn, /ALLOWED_ORIGIN/);
  assert.match(edgeFn, /escapeHtml/);

  // db.ts has no null room bypass and no non-atomic booking fallback
  assert.doesNotMatch(dbTs, /p_room_id:\s*null/);
  assert.doesNotMatch(dbTs, /from\('bookings'\)\s*\.insert\(/);
  assert.match(dbTs, /rpc\('confirm_booking_atomic'/);
  assert.match(dbTs, /rpc\('record_payment_atomic'/);
  assert.match(dbTs, /rpc\('update_booking_status_atomic'/);

  // No stale Firebase references in Staff UI
  assert.doesNotMatch(staffUi, /Firebase Auth UID/i);
});
