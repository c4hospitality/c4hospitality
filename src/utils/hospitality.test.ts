import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  calculateNights,
  calculatePaymentSummary,
  calculateStayTariff,
  formatBookingRef,
  generateEnquiryReference,
  getNextBookingSequence,
  isSafeHttpUrl,
  slugify,
  validateEmail,
  validatePhone,
} from './hospitality';

test('calculateNights returns exact night count and rejects reversed ranges', () => {
  assert.equal(calculateNights('2027-03-10', '2027-03-14'), 4);
  assert.equal(calculateNights('2027-03-14', '2027-03-10'), 0);
  assert.equal(calculateNights('2027-03-10', '2027-03-10'), 0);
});

test('generateEnquiryReference matches required C4E format', () => {
  const ref = generateEnquiryReference(2027);
  assert.match(ref, /^C4E-2027-[A-Z0-9]{6}$/);
});

test('formatBookingRef and getNextBookingSequence increment sequentially', () => {
  assert.equal(formatBookingRef(1, 2027), 'C4H-2027-0001');
  assert.equal(
    getNextBookingSequence(['C4H-2027-0001', 'C4H-2027-0009', 'C4H-2026-0050'], 2027),
    10,
  );
});

test('calculatePaymentSummary tracks unpaid, partial, paid, and refunded', () => {
  assert.equal(calculatePaymentSummary(20000, []).paymentStatus, 'Unpaid');
  const partial = calculatePaymentSummary(20000, [
    { amount: 5000, paymentType: 'Advance' },
  ]);
  assert.equal(partial.balanceAmount, 15000);
  assert.equal(partial.paymentStatus, 'Partially Paid');

  const paid = calculatePaymentSummary(20000, [
    { amount: 10000, paymentType: 'Advance' },
    { amount: 10000, paymentType: 'Final Payment' },
  ]);
  assert.equal(paid.balanceAmount, 0);
  assert.equal(paid.paymentStatus, 'Paid');

  const refunded = calculatePaymentSummary(20000, [
    { amount: 10000, paymentType: 'Advance' },
    { amount: 10000, paymentType: 'Refund' },
  ]);
  assert.equal(refunded.paymentStatus, 'Refunded');
  assert.equal(refunded.balanceAmount, 20000);
});

test('calculateStayTariff computes weekday/weekend split, extras, and tax', () => {
  // 2027-03-04 (Thu), 2027-03-05 (Fri - weekend), 2027-03-06 (Sat - weekend)
  const result = calculateStayTariff({
    checkIn: '2027-03-04',
    checkOut: '2027-03-07',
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
  assert.equal(result.roomSubtotal, (4000 + 10000) * 2);
  assert.equal(result.extrasSubtotal, 3000);
  assert.equal(result.taxAmount, 3720);
  assert.equal(result.grandTotal, 34720);
});

test('validation helpers reject unsafe URLs, placeholder WhatsApp numbers, and bad emails', () => {
  assert.equal(validateEmail('guest@example.com'), true);
  assert.equal(validateEmail('invalid-email'), false);
  assert.equal(validatePhone('+91 98765 43210'), true);
  assert.equal(validatePhone('123'), false);
  assert.equal(buildWhatsAppUrl('[Official number to be updated]', 'Hello'), null);
  assert.equal(
    buildWhatsAppUrl('+91 98765 43210', 'Hi C4'),
    'https://wa.me/919876543210?text=Hi%20C4',
  );
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(slugify('Greenos Hotel Gangtok!'), 'greenos-hotel-gangtok');
});
