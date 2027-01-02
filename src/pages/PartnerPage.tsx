import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { updateDocumentSeo } from '../lib/router';
import { submitPartnerEnquiry } from '../lib/db';
import { partnerEnquirySchema } from '../lib/validation';

export function PartnerPage() {
  const [propertyName, setPropertyName] = useState('');
  const [location, setLocation] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roomCount, setRoomCount] = useState('');
  const [currentChannels, setCurrentChannels] = useState('');
  const [servicesRequired, setServicesRequired] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    updateDocumentSeo({
      title: 'Partner With Us – C4 Hospitality',
      description:
        'Partner with C4 Hospitality for hotel sales, marketing, representation, and reservation management across Sikkim, Darjeeling, and Northeast India.',
      path: '/partner',
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = partnerEnquirySchema.safeParse({
      propertyName,
      location,
      ownerName,
      designation: designation || undefined,
      phone,
      email,
      roomCount: roomCount ? Number(roomCount) : undefined,
      currentChannels: currentChannels || undefined,
      servicesRequired: servicesRequired || undefined,
      message: message || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please review the form fields.');
      return;
    }
    setSubmitting(true);
    try {
      await submitPartnerEnquiry(parsed.data);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit partnership enquiry at this moment. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-[#101D3A] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10">
          <p className="text-xs font-medium tracking-[0.16em] text-[#D4B569]">
            For Hotel Owners
          </p>
          <h1 className="mt-3 font-serif-display text-5xl font-medium lg:text-6xl">
            Partner With C4 Hospitality
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#F7F4ED]/80">
            We represent independent hotels, boutique resorts, and mountain lodges across Sikkim, Darjeeling, and Northeast India with disciplined sales, marketing, distribution, and reservation management.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <h2 className="font-serif-display text-3xl text-[#101D3A]">
              Built for Long-Term Commercial Alignment
            </h2>
            <p className="text-sm leading-relaxed text-[#575F59]">
              Whether you operate an established city property in Gangtok, a heritage retreat in Darjeeling, or a seasonal lodge in North Sikkim, C4 Hospitality brings structured commercial representation without compromising your brand identity or contract confidentiality.
            </p>
            <div className="divide-y divide-[#E3DDD0] border-y border-[#E3DDD0] text-sm">
              <div className="py-4">Dedicated sales and travel-trade representation</div>
              <div className="py-4">Confidential B2B rate storage and administration</div>
              <div className="py-4">End-to-end guest enquiry, quotation, and voucher workflow</div>
              <div className="py-4">Scalable multi-property portfolio support</div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {done ? (
              <div className="border border-[#E3DDD0] bg-white p-10">
                <CheckCircle2 className="h-9 w-9 text-[#101D3A]" strokeWidth={1.5} />
                <h2 className="mt-4 font-serif-display text-3xl text-[#101D3A]">
                  Partnership Request Received
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#575F59]">
                  Thank you for reaching out to C4 Hospitality regarding {propertyName}. Our team will review your property details and contact you shortly to discuss representation options.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-5 border border-[#E3DDD0] bg-white p-8"
              >
                {error && (
                  <div role="alert" className="border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#9B2C2C]">
                    {error}
                  </div>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pt-prop" className="block text-xs font-medium text-[#202622]">Hotel / Property Name *</label>
                    <input
                      id="pt-prop"
                      type="text"
                      required
                      value={propertyName}
                      onChange={(e) => setPropertyName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-loc" className="block text-xs font-medium text-[#202622]">Property Location *</label>
                    <input
                      id="pt-loc"
                      type="text"
                      required
                      placeholder="City, State"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-owner" className="block text-xs font-medium text-[#202622]">Contact Person *</label>
                    <input
                      id="pt-owner"
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-desig" className="block text-xs font-medium text-[#202622]">Designation</label>
                    <input
                      id="pt-desig"
                      type="text"
                      placeholder="Owner, General Manager, Director…"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-phone" className="block text-xs font-medium text-[#202622]">Phone Number *</label>
                    <input
                      id="pt-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-email" className="block text-xs font-medium text-[#202622]">Email Address *</label>
                    <input
                      id="pt-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-rooms" className="block text-xs font-medium text-[#202622]">Number of Rooms</label>
                    <input
                      id="pt-rooms"
                      type="number"
                      min={1}
                      value={roomCount}
                      onChange={(e) => setRoomCount(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-channels" className="block text-xs font-medium text-[#202622]">Current Distribution Channels</label>
                    <input
                      id="pt-channels"
                      type="text"
                      placeholder="OTAs, Direct, Travel Agents…"
                      value={currentChannels}
                      onChange={(e) => setCurrentChannels(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="pt-services" className="block text-xs font-medium text-[#202622]">Services Required</label>
                  <input
                    id="pt-services"
                    type="text"
                    placeholder="Sales Management, Reservation Desk, B2B Distribution, Marketing…"
                    value={servicesRequired}
                    onChange={(e) => setServicesRequired(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pt-msg" className="block text-xs font-medium text-[#202622]">Additional Message</label>
                  <textarea
                    id="pt-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D3C4] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#101D3A] px-7 py-3 text-sm font-semibold text-[#F7F4ED] hover:bg-[#182B52] disabled:opacity-60"
                >
                  {submitting ? 'Sending Request…' : 'Submit Partnership Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
