import React, { useMemo, useState } from 'react';
import { recordPayment, saveCustomer } from '../../lib/db';
import { formatCurrency } from '../../utils/hospitality';
import type {
  Booking,
  Customer,
  Enquiry,
  Payment,
  PaymentMode,
  PaymentType,
} from '../../types/hospitality';

export function CustomersModule({
  customers,
  enquiries,
  bookings,
  onRefresh,
}: {
  customers: Customer[];
  enquiries: Enquiry[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Customer> | null>(null);
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return customers.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(q);
    });
  }, [customers, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name || !editing.phone || !editing.email) return;
    await saveCustomer({
      id: editing.id,
      name: editing.name,
      phone: editing.phone,
      whatsapp: editing.whatsapp,
      email: editing.email,
      address: editing.address,
      remarks: editing.remarks,
    });
    setNotice('Customer record saved.');
    setEditing(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {notice && <div className="border border-[#D6BD88] bg-white px-4 py-3 text-sm text-[#173D32]">{notice}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E2D9] bg-white p-4">
        <input
          type="search"
          placeholder="Search customer name, phone, email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-[#D9D5CA] px-3 py-2 text-xs w-72 max-w-full"
        />
        <button
          type="button"
          onClick={() => setEditing({ name: '', phone: '', whatsapp: '', email: '', address: '', remarks: '' })}
          className="bg-[#173D32] px-4 py-2 text-xs font-semibold text-[#F8F7F2]"
        >
          Add Customer
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="border border-[#173D32] bg-white p-6 space-y-4">
          <h2 className="font-serif-display text-2xl text-[#173D32]">{editing.id ? 'Edit Customer' : 'Add Customer'}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input required placeholder="Full Name *" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input required placeholder="Phone *" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="WhatsApp" value={editing.whatsapp || ''} onChange={(e) => setEditing({ ...editing, whatsapp: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input required type="email" placeholder="Email *" value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Address" value={editing.address || ''} onChange={(e) => setEditing({ ...editing, address: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs sm:col-span-2" />
            <input placeholder="Customer remarks" value={editing.remarks || ''} onChange={(e) => setEditing({ ...editing, remarks: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs sm:col-span-2" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="bg-[#173D32] px-5 py-2 text-xs font-semibold text-[#F8F7F2]">Save</button>
            <button type="button" onClick={() => setEditing(null)} className="border border-[#E5E2D9] px-5 py-2 text-xs">Cancel</button>
          </div>
        </form>
      )}

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F8F7F2] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Phone / WhatsApp</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3 text-right">Enquiries</th>
              <th className="px-4 py-3 text-right">Bookings</th>
              <th className="px-4 py-3 text-right">Total Value</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A625D]">No customer records yet. Customers are created automatically when enquiries convert to bookings.</td></tr>
            ) : (
              filtered.map((c) => {
                const cEnq = enquiries.filter((e) => e.email.toLowerCase() === c.email.toLowerCase());
                const cBook = bookings.filter((b) => (b.customerEmail || '').toLowerCase() === c.email.toLowerCase() || b.customerId === c.id);
                const val = cBook.filter((b) => b.bookingStatus !== 'Cancelled').reduce((s, b) => s + (b.totalAmount || 0), 0);
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium text-[#173D32]">{c.name}</td>
                    <td className="px-4 py-3 tabular-nums">{c.phone}{c.whatsapp && c.whatsapp !== c.phone ? ` / ${c.whatsapp}` : ''}</td>
                    <td className="px-4 py-3">{c.email}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{cEnq.length}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{cBook.length}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(val)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setEditing(c)} className="font-semibold text-[#173D32]">Edit</button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PaymentsModule({
  bookings,
  payments,
  onRefresh,
}: {
  bookings: Booking[];
  payments: Payment[];
  onRefresh: () => Promise<void>;
}) {
  const [bookingId, setBookingId] = useState(bookings[0]?.id || '');
  const [paymentType, setPaymentType] = useState<PaymentType>('Advance');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Bank Transfer');
  const [transactionRef, setTransactionRef] = useState('');
  const [remarks, setRemarks] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedBooking = bookings.find((b) => b.id === bookingId);

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking || !amount || Number(amount) <= 0) {
      setNotice('Select a booking and enter a positive payment amount.');
      return;
    }
    setSaving(true);
    try {
      const existingForBooking = payments.filter((p) => p.bookingId === selectedBooking.id);
      await recordPayment(
        {
          bookingId: selectedBooking.id,
          bookingRef: selectedBooking.bookingRef,
          customerName: selectedBooking.customerName,
          hotelName: selectedBooking.hotelName,
          paymentType,
          amount: Number(amount),
          paymentDate,
          paymentMode,
          transactionRef,
          remarks,
        },
        selectedBooking,
        existingForBooking,
      );
      setAmount('');
      setTransactionRef('');
      setRemarks('');
      setNotice(`Payment recorded for ${selectedBooking.bookingRef}. Booking balance updated.`);
      await onRefresh();
    } catch (err) {
      setNotice(`Error: ${err instanceof Error ? err.message : 'Unable to record payment'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && <div className="border border-[#D6BD88] bg-white px-4 py-3 text-sm text-[#173D32]">{notice}</div>}

      <form onSubmit={handleRecord} className="border border-[#E5E2D9] bg-white p-6 space-y-4">
        <h2 className="font-serif-display text-2xl text-[#173D32]">Record Manual Payment</h2>
        <p className="text-xs text-[#5A625D]">No payment gateway is connected. Record offline transfers, UPI, cash, or refunds manually; booking balances recalculate automatically.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <select required value={bookingId} onChange={(e) => setBookingId(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs sm:col-span-2">
            <option value="">Select Booking…</option>
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.bookingRef} — {b.customerName} (Balance: {formatCurrency(b.balanceAmount)})
              </option>
            ))}
          </select>
          <select value={paymentType} onChange={(e) => setPaymentType(e.target.value as PaymentType)} className="border border-[#D9D5CA] px-3 py-2 text-xs">
            <option value="Advance">Advance</option>
            <option value="Second Payment">Second Payment</option>
            <option value="Final Payment">Final Payment</option>
            <option value="Refund">Refund</option>
          </select>
          <input required type="number" min={1} placeholder="Amount (INR) *" value={amount} onChange={(e) => setAmount(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
          <input required type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
          <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as PaymentMode)} className="border border-[#D9D5CA] px-3 py-2 text-xs">
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="UPI">UPI</option>
            <option value="Cash">Cash</option>
            <option value="Cheque">Cheque</option>
            <option value="Card">Card</option>
            <option value="Other">Other</option>
          </select>
          <input placeholder="Transaction Reference" value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
          <input placeholder="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs sm:col-span-2" />
        </div>
        <button type="submit" disabled={saving} className="bg-[#173D32] px-6 py-2.5 text-xs font-semibold text-[#F8F7F2]">
          {saving ? 'Recording…' : 'Record Payment'}
        </button>
      </form>

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F8F7F2] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Booking Ref</th>
              <th className="px-4 py-3">Guest / Hotel</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Mode / Ref</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {payments.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-[#5A625D]">No payment transactions recorded yet.</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 tabular-nums font-mono">{p.paymentDate}</td>
                  <td className="px-4 py-3 font-mono text-[#173D32]">{p.bookingRef}</td>
                  <td className="px-4 py-3">{p.customerName || '—'} · {p.hotelName || '—'}</td>
                  <td className="px-4 py-3">{p.paymentType}</td>
                  <td className="px-4 py-3 text-[#5A625D]">{p.paymentMode}{p.transactionRef ? ` · ${p.transactionRef}` : ''}</td>
                  <td className={`px-4 py-3 text-right font-mono tabular-nums font-medium ${p.paymentType === 'Refund' ? 'text-[#9B2C2C]' : 'text-[#173D32]'}`}>
                    {p.paymentType === 'Refund' ? '-' : ''}{formatCurrency(p.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
