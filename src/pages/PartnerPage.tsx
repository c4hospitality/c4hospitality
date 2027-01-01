import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { updateDocumentSeo } from '../lib/router';
import { submitPartnerEnquiry } from '../lib/db';
import { validateEmail, validatePhone } from '../utils/hospitality';

export function PartnerPage() {
  const [propertyName, setPropertyName] = useState('');
  const [location, setLocation] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roomCount, setRoomCount] = useState('');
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
    if (propertyName.trim().length < 2 || location.trim().length < 2 || ownerName.trim().length < 2) {
      setError('Please complete property name, location, and contact person.');
      return;
    }
    if (!validatePhone(phone) || !validateEmail(email)) {
      setError('Please enter a valid phone number and email address.');
      return;
    }
    setSubmitting(true);
    try {
      await submitPartnerEnquiry({
        propertyName,
        location,
        ownerName,
        phone,
        email,
        roomCount: roomCount ? Number(roomCount) : undefined,
        message,
      });
      setDone(true);
    } catch (err) {
      console.error(err);
      setError('Unable to submit partnership enquiry at this moment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-[#102A23] text-[#F8F7F2]">
        <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10">
          <p className="text-xs font-medium tracking-[0.16em] text-[#D6BD88]">
            For Hotel Owners
          </p>
          <h1 className="mt-3 font-serif-display text-5xl font-medium lg:text-6xl">
            Partner With C4 Hospitality
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#F8F7F2]/80">
            We represent independent hotels, boutique resorts, and mountain lodges across Sikkim, Darjeeling, and Northeast India with disciplined sales, marketing, and reservation management.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <h2 className="font-serif-display text-3xl text-[#173D32]">
              Built for Long-Term Commercial Alignment
            </h2>
            <p className="text-sm leading-relaxed text-[#5A625D]">
              Whether you operate an established city property in Gangtok, a heritage retreat in Darjeeling, or a seasonal lodge in North Sikkim, C4 Hospitality brings structured commercial representation without compromising your brand identity or contract confidentiality.
            </p>
            <div className="divide-y divide-[#E5E2D9] border-y border-[#E5E2D9] text-sm">
              <div className="py-4">Dedicated sales and travel-trade representation</div>
              <div className="py-4">Confidential B2B rate storage and administration</div>
              <div className="py-4">End-to-end guest enquiry and voucher workflow</div>
              <div className="py-4">Scalable multi-property portfolio support</div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {done ? (
              <div className="border border-[#E5E2D9] bg-white p-10">
                <CheckCircle2 className="h-9 w-9 text-[#173D32]" strokeWidth={1.5} />
                <h2 className="mt-4 font-serif-display text-3xl text-[#173D32]">
                  Partnership Request Received
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">
                  Thank you for reaching out to C4 Hospitality regarding {propertyName}. Our team will review your property details and contact you shortly to discuss representation options.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5 border border-[#E5E2D9] bg-white p-8">
                {error && (
                  <div role="alert" className="border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#9B2C2C]">
                    {error}
                  </div>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pt-prop" className="block text-xs font-medium text-[#252A27]">Property Name *</label>
                    <input
                      id="pt-prop"
                      type="text"
                      required
                      value={propertyName}
                      onChange={(e) => setPropertyName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-loc" className="block text-xs font-medium text-[#252A27]">Location *</label>
                    <input
                      id="pt-loc"
                      type="text"
                      required
                      placeholder="City, State"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-owner" className="block text-xs font-medium text-[#252A27]">Owner / Manager Name *</label>
                    <input
                      id="pt-owner"
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-rooms" className="block text-xs font-medium text-[#252A27]">Approximate Room Count</label>
                    <input
                      id="pt-rooms"
                      type="number"
                      min={1}
                      value={roomCount}
                      onChange={(e) => setRoomCount(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-phone" className="block text-xs font-medium text-[#252A27]">Phone Number *</label>
                    <input
                      id="pt-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-email" className="block text-xs font-medium text-[#252A27]">Email Address *</label>
                    <input
                      id="pt-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="pt-msg" className="block text-xs font-medium text-[#252A27]">Tell Us About Your Property</label>
                  <textarea
                    id="pt-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#173D32] px-7 py-3 text-sm font-semibold text-[#F8F7F2] hover:bg-[#102A23] disabled:opacity-60"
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
