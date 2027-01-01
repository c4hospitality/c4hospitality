import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { Booking, SiteSettings } from '../types/hospitality';
import { calculateNights, formatCurrency } from '../utils/hospitality';

export function downloadBookingVoucherPDF(booking: Booking, settings: SiteSettings): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const nights = calculateNights(booking.checkIn, booking.checkOut);

  // Header band - Forest Green
  doc.setFillColor(23, 61, 50);
  doc.rect(0, 0, pageWidth, 38, 'F');

  doc.setTextColor(214, 189, 136); // Champagne gold
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.text('C4 HOSPITALITY', 16, 17);

  doc.setTextColor(248, 247, 242);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(settings.tagline || 'Connecting Exceptional Hotels With Exceptional Guests.', 16, 24);
  doc.text('Hotel Sales | Marketing | Representation | Reservations', 16, 30);

  doc.setTextColor(214, 189, 136);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('BOOKING CONFIRMATION VOUCHER', pageWidth - 16, 17, { align: 'right' });
  doc.setTextColor(248, 247, 242);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Ref: ${booking.bookingRef}`, pageWidth - 16, 24, { align: 'right' });
  doc.text(`Status: ${booking.bookingStatus}`, pageWidth - 16, 30, { align: 'right' });

  let y = 48;
  doc.setTextColor(37, 42, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Guest Details', 16, y);
  doc.text('Property Details', pageWidth / 2 + 4, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Guest Name: ${booking.customerName}`, 16, y);
  doc.text(`Hotel: ${booking.hotelName}`, pageWidth / 2 + 4, y);
  y += 5.5;
  doc.text(`Phone: ${booking.customerPhone}`, 16, y);
  doc.text(`Location: ${booking.hotelLocation || 'Sikkim / Darjeeling / Northeast India'}`, pageWidth / 2 + 4, y);
  y += 5.5;
  if (booking.customerEmail) {
    doc.text(`Email: ${booking.customerEmail}`, 16, y);
  }
  doc.text(`Meal Plan: ${booking.mealPlan || 'As per quotation'}`, pageWidth / 2 + 4, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    head: [['Stay Details', 'Check-in', 'Check-out', 'Nights', 'Rooms', 'Guests', 'Category']],
    body: [
      [
        booking.hotelName,
        booking.checkIn,
        booking.checkOut,
        String(nights),
        String(booking.rooms),
        `${booking.adults} Adults, ${booking.children} Child`,
        booking.roomCategory || 'As confirmed',
      ],
    ],
    headStyles: { fillColor: [23, 61, 50], textColor: [248, 247, 242], fontSize: 8.5 },
    bodyStyles: { textColor: [37, 42, 39], fontSize: 8.5 },
    theme: 'grid',
    margin: { left: 16, right: 16 },
  });

  const afterStayY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 25;

  // Payment Summary (NO confidential B2B supplier tariff printed on guest voucher!)
  autoTable(doc, {
    startY: afterStayY + 8,
    head: [['Payment Summary', 'Amount (INR)']],
    body: [
      ['Total Booking Value', formatCurrency(booking.totalAmount)],
      ['Advance / Payments Received', formatCurrency(booking.advanceReceived)],
      ['Balance Payable', formatCurrency(booking.balanceAmount)],
      ['Payment Status', booking.paymentStatus],
    ],
    headStyles: { fillColor: [16, 42, 35], textColor: [214, 189, 136], fontSize: 9 },
    bodyStyles: { textColor: [37, 42, 39], fontSize: 9 },
    columnStyles: { 1: { halign: 'right' } },
    theme: 'striped',
    margin: { left: 16, right: 16 },
  });

  const afterPayY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? afterStayY + 45;

  let policyY = afterPayY + 12;
  if (booking.remarks) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Special Notes & Remarks', 16, policyY);
    policyY += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const wrappedRemarks = doc.splitTextToSize(booking.remarks, pageWidth - 32);
    doc.text(wrappedRemarks, 16, policyY);
    policyY += wrappedRemarks.length * 4.5 + 6;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Booking Policies', 16, policyY);
  policyY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const policyText = settings.bookingPolicySummary || 'Valid government photo ID is required for all guests at check-in. Early check-in and late check-out are subject to availability.';
  const wrappedPolicy = doc.splitTextToSize(policyText, pageWidth - 32);
  doc.text(wrappedPolicy, 16, policyY);

  // Footer
  doc.setDrawColor(214, 189, 136);
  doc.line(16, 268, pageWidth - 16, 268);
  doc.setFontSize(8);
  doc.setTextColor(90, 98, 93);
  doc.text(
    `C4 Hospitality · Phone: ${settings.phone} · Email: ${settings.email}`,
    pageWidth / 2,
    274,
    { align: 'center' },
  );
  doc.text(settings.officeAddress, pageWidth / 2, 279, { align: 'center' });

  doc.save(`${booking.bookingRef}-voucher.pdf`);
}

export function exportRowsToExcel(
  filename: string,
  sheetName: string,
  rows: Record<string, string | number | boolean | null | undefined>[],
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}

export function exportTableToPDF(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(23, 61, 50);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');
  doc.setTextColor(214, 189, 136);
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.text('C4 HOSPITALITY', 14, 12);
  doc.setTextColor(248, 247, 242);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${title}  |  ${subtitle}`, 14, 19);

  autoTable(doc, {
    startY: 30,
    head: [headers],
    body: rows,
    headStyles: { fillColor: [23, 61, 50], textColor: [248, 247, 242], fontSize: 8 },
    bodyStyles: { textColor: [37, 42, 39], fontSize: 7.5 },
    theme: 'striped',
    margin: { left: 12, right: 12 },
  });

  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  doc.save(safeName);
}
