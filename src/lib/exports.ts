import type { jsPDF as JsPDFInstance } from 'jspdf';
import type {
  Booking,
  HotelSettlement,
  Payment,
  Quotation,
  SiteSettings,
} from '../types/hospitality';
import { calculateNights, formatCurrency } from '../utils/hospitality';

async function loadPdfLibs() {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  return { jsPDF, autoTable };
}

async function loadXlsxLib() {
  return import('xlsx');
}

function drawBrandHeader(
  doc: JsPDFInstance,
  title: string,
  subtitleRight: string,
  settings: SiteSettings,
  metaRight?: string,
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  // Forest Green #123C32
  doc.setFillColor(18, 60, 50);
  doc.rect(0, 0, pageWidth, 38, 'F');

  // Champagne Gold #C6A66B
  doc.setTextColor(198, 166, 107);
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.text(settings.companyName?.toUpperCase() || 'C4 HOSPITALITY', 16, 17);

  // Warm Ivory #F7F4ED
  doc.setTextColor(247, 244, 237);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(settings.tagline || 'Elevating Hospitality. Maximising Hotel Performance.', 16, 24);
  doc.text(settings.supportingLine || 'Strategic Hotel Sales, Marketing & Reservation Management', 16, 30);

  doc.setTextColor(198, 166, 107);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(title, pageWidth - 16, 17, { align: 'right' });
  doc.setTextColor(247, 244, 237);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(subtitleRight, pageWidth - 16, 24, { align: 'right' });
  if (metaRight) {
    doc.text(metaRight, pageWidth - 16, 30, { align: 'right' });
  }
  return 48;
}

function drawFooter(doc: JsPDFInstance, settings: SiteSettings): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setDrawColor(198, 166, 107);
  doc.line(16, 268, pageWidth - 16, 268);
  doc.setFontSize(8);
  doc.setTextColor(87, 95, 89);
  doc.text(
    `${settings.companyName || 'C4 Hospitality'} · Phone: ${settings.phone} · Email: ${settings.email}`,
    pageWidth / 2,
    274,
    { align: 'center' },
  );
  doc.text(settings.officeAddress || '', pageWidth / 2, 279, { align: 'center' });
}

export async function downloadBookingVoucherPDF(booking: Booking, settings: SiteSettings): Promise<void> {
  const { jsPDF, autoTable } = await loadPdfLibs();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const nights = calculateNights(booking.checkIn, booking.checkOut);
  let y = drawBrandHeader(
    doc,
    'BOOKING CONFIRMATION VOUCHER',
    `Ref: ${booking.bookingRef}`,
    settings,
    `Status: ${booking.bookingStatus}`,
  );

  doc.setTextColor(32, 38, 34);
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
  if (booking.customerEmail) doc.text(`Email: ${booking.customerEmail}`, 16, y);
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
    headStyles: { fillColor: [18, 60, 50], textColor: [247, 244, 237], fontSize: 8.5 },
    bodyStyles: { textColor: [32, 38, 34], fontSize: 8.5 },
    theme: 'grid',
    margin: { left: 16, right: 16 },
  });

  const afterStayY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 25;

  // Confidential supplier B2B tariff is strictly excluded from guest vouchers
  autoTable(doc, {
    startY: afterStayY + 8,
    head: [['Payment Summary', 'Amount (INR)']],
    body: [
      ['Total Booking Value', formatCurrency(booking.totalAmount)],
      ['Advance / Payments Received', formatCurrency(booking.advanceReceived)],
      ['Balance Payable', formatCurrency(booking.balanceAmount)],
      ['Payment Status', booking.paymentStatus],
    ],
    headStyles: { fillColor: [23, 77, 63], textColor: [198, 166, 107], fontSize: 9 },
    bodyStyles: { textColor: [32, 38, 34], fontSize: 9 },
    columnStyles: { 1: { halign: 'right' } },
    theme: 'striped',
    margin: { left: 16, right: 16 },
  });

  let policyY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? afterStayY + 45) + 12;

  if (booking.remarks) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Special Notes & Remarks', 16, policyY);
    policyY += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const wrapped = doc.splitTextToSize(booking.remarks, pageWidth - 32);
    doc.text(wrapped, 16, policyY);
    policyY += wrapped.length * 4.5 + 6;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Booking Policies', 16, policyY);
  policyY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const policyText = settings.bookingPolicySummary || 'Valid photo ID required at check-in.';
  doc.text(doc.splitTextToSize(policyText, pageWidth - 32), 16, policyY);

  drawFooter(doc, settings);
  doc.save(`${booking.bookingRef}-voucher.pdf`);
}

export async function downloadQuotationPDF(quotation: Quotation, settings: SiteSettings): Promise<void> {
  const { jsPDF, autoTable } = await loadPdfLibs();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = drawBrandHeader(
    doc,
    'OFFICIAL QUOTATION',
    `Ref: ${quotation.quotationRef} (v${quotation.version})`,
    settings,
    quotation.validUntil ? `Valid until: ${quotation.validUntil}` : `Status: ${quotation.status}`,
  );

  doc.setTextColor(32, 38, 34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Prepared For: ${quotation.customerName}`, 16, y);
  doc.text(`Property: ${quotation.hotelName}`, pageWidth / 2 + 4, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  if (quotation.customerPhone) doc.text(`Phone: ${quotation.customerPhone}`, 16, y);
  doc.text(
    `Stay: ${quotation.checkIn} to ${quotation.checkOut} (${quotation.nights} nights)`,
    pageWidth / 2 + 4,
    y,
  );
  y += 5.5;
  if (quotation.customerEmail) doc.text(`Email: ${quotation.customerEmail}`, 16, y);
  doc.text(
    `${quotation.rooms} Rooms · ${quotation.adults} Adults · ${quotation.children} Child · ${quotation.mealPlan || 'CP'}`,
    pageWidth / 2 + 4,
    y,
  );
  y += 10;

  const itemRows = (quotation.items || []).map((item) => [
    item.description,
    String(item.quantity),
    formatCurrency(item.unitPrice),
    `${item.taxPercent}%`,
    formatCurrency(item.lineTotal),
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Description', 'Qty', 'Rate', 'Tax', 'Total']],
    body: itemRows.length
      ? itemRows
      : [['Hotel Stay Package', String(quotation.rooms), formatCurrency(quotation.subtotal), '—', formatCurrency(quotation.totalAmount)]],
    headStyles: { fillColor: [18, 60, 50], textColor: [247, 244, 237], fontSize: 8.5 },
    bodyStyles: { textColor: [32, 38, 34], fontSize: 8.5 },
    columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
    margin: { left: 16, right: 16 },
  });

  const afterItems = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30) + 6;
  autoTable(doc, {
    startY: afterItems,
    body: [
      ['Subtotal', formatCurrency(quotation.subtotal)],
      ['Taxes & GST', formatCurrency(quotation.taxAmount)],
      ['Discount', formatCurrency(quotation.discountAmount)],
      ['Total Quotation Value', formatCurrency(quotation.totalAmount)],
    ],
    columnStyles: { 0: { fontStyle: 'bold' }, 1: { halign: 'right', fontStyle: 'bold' } },
    theme: 'plain',
    margin: { left: 110, right: 16 },
  });

  let notesY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? afterItems + 30) + 10;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment & Cancellation Terms', 16, notesY);
  notesY += 5;
  doc.setFont('helvetica', 'normal');
  const terms = `${quotation.paymentTerms || settings.paymentTermsSummary || ''}\n${quotation.cancellationPolicy || settings.cancellationPolicySummary || ''}`.trim();
  doc.text(doc.splitTextToSize(terms || 'Subject to final availability at confirmation.', pageWidth - 32), 16, notesY);

  drawFooter(doc, settings);
  doc.save(`${quotation.quotationRef}-v${quotation.version}.pdf`);
}

export async function downloadPaymentReceiptPDF(payment: Payment, settings: SiteSettings): Promise<void> {
  const { jsPDF, autoTable } = await loadPdfLibs();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const y = drawBrandHeader(
    doc,
    'PAYMENT RECEIPT',
    `Booking Ref: ${payment.bookingRef}`,
    settings,
    `Date: ${payment.paymentDate}`,
  );
  autoTable(doc, {
    startY: y,
    head: [['Field', 'Details']],
    body: [
      ['Guest Name', payment.customerName || '—'],
      ['Hotel', payment.hotelName || '—'],
      ['Payment Type', payment.paymentType],
      ['Payment Mode', payment.paymentMode],
      ['Transaction Ref', payment.transactionRef || '—'],
      ['Amount Received', formatCurrency(payment.amount)],
      ['Recorded By', payment.recordedBy || '—'],
    ],
    headStyles: { fillColor: [18, 60, 50], textColor: [247, 244, 237] },
    margin: { left: 16, right: 16 },
  });
  drawFooter(doc, settings);
  doc.save(`${payment.bookingRef}-receipt-${payment.paymentDate}.pdf`);
}

export async function downloadSettlementStatementPDF(settlement: HotelSettlement, settings: SiteSettings): Promise<void> {
  const { jsPDF, autoTable } = await loadPdfLibs();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const y = drawBrandHeader(
    doc,
    'HOTEL SETTLEMENT STATEMENT',
    `Ref: ${settlement.settlementRef}`,
    settings,
    `${settlement.periodStart} to ${settlement.periodEnd}`,
  );
  autoTable(doc, {
    startY: y,
    head: [['Line Item', 'Amount (INR)']],
    body: [
      ['Partner Hotel', settlement.hotelName || settlement.hotelId],
      ['Gross Booking Value', formatCurrency(settlement.grossBookingValue)],
      ['Less: C4 Commission', formatCurrency(settlement.commissionAmount)],
      ['Less: Refunds Deducted', formatCurrency(settlement.refundsDeducted)],
      ['Additional Charges', formatCurrency(settlement.additionalCharges)],
      ['Net Hotel Payable', formatCurrency(settlement.netHotelPayable)],
      ['Amount Paid to Hotel', formatCurrency(settlement.amountPaid)],
      ['Outstanding Balance', formatCurrency(settlement.outstandingAmount)],
      ['Status', settlement.status],
    ],
    headStyles: { fillColor: [18, 60, 50], textColor: [247, 244, 237] },
    columnStyles: { 1: { halign: 'right' } },
    margin: { left: 16, right: 16 },
  });
  drawFooter(doc, settings);
  doc.save(`${settlement.settlementRef}-statement.pdf`);
}

export async function exportRowsToExcel(
  filename: string,
  sheetName: string,
  rows: Record<string, string | number | boolean | null | undefined>[],
): Promise<void> {
  const XLSX = await loadXlsxLib();
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}

export async function exportTableToPDF(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
): Promise<void> {
  const { jsPDF, autoTable } = await loadPdfLibs();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(18, 60, 50);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');
  doc.setTextColor(198, 166, 107);
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.text('C4 HOSPITALITY', 14, 12);
  doc.setTextColor(247, 244, 237);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${title}  |  ${subtitle}`, 14, 19);

  autoTable(doc, {
    startY: 30,
    head: [headers],
    body: rows,
    headStyles: { fillColor: [18, 60, 50], textColor: [247, 244, 237], fontSize: 8 },
    bodyStyles: { textColor: [32, 38, 34], fontSize: 7.5 },
    theme: 'striped',
    margin: { left: 12, right: 12 },
  });

  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  doc.save(safeName);
}
