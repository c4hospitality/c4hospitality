import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { updateDocumentSeo } from '../lib/router';
import { submitContactMessage } from '../lib/db';
import { buildWhatsAppUrl, validateEmail } from '../utils/hospitality';
import type { SiteSettings } from '../types/hospitality';

export function ContactPage({ settings }: { settings: SiteSettings }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    updateDocumentSeo({
      title: 'Contact Us – C4 Hospitality',
      description:
        'Contact the C4 Hospitality sales, marketing, and reservation team for Sikkim, Darjeeling, and Northeast India hotels.',
      path: '/contact',
    });
  }, []);

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello C4 Hospitality, I am reaching out from your website.',
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || subject.trim().length < 2 || message.trim().length < 5) {
      setError('Please enter your name, subject, and message.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, phone, subject, message });
      setDone(true);
    } catch (err) {
      console.error(err);
      setError('Could not send your message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-[#123C32] text-[#F7F4ED]">
        <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10">
          <p className="text-xs font-medium tracking-[0.16em] text-[#C6A66B]">
            Get in Touch
          </p>
          <h1 className="mt-3 font-serif-display text-5xl font-medium lg:text-6xl">
            Contact Us
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#F7F4ED]/80">
            Reach our reservation desk or hotel representation team. Official contact details are managed directly inside the C4 Hospitality settings panel.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-serif-display text-3xl text-[#174D3F]">Official Details</h2>
            <dl className="mt-6 space-y-5 border-t border-[#E5E2D9] pt-6 text-sm">
              <div>
                <dt className="text-xs text-[#5A625D]">Business Phone</dt>
                <dd className="mt-1 font-medium text-[#202622]">{settings.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5A625D]">WhatsApp Desk</dt>
                <dd className="mt-1 font-medium text-[#202622]">{settings.whatsappNumber}</dd>
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block border-b border-[#174D3F] pb-0.5 text-xs font-semibold text-[#174D3F]"
                  >
                    Chat on WhatsApp
                  </a>
                ) : (
                  <p className="mt-1 text-xs text-[#5A625D]">
                    WhatsApp link activates automatically once the official number is added in Admin Settings.
                  </p>
                )}
              </div>
              <div>
                <dt className="text-xs text-[#5A625D]">Email Address</dt>
                <dd className="mt-1 font-medium text-[#202622]">
                  <a
                    href={`mailto:${
                      settings.email && !settings.email.startsWith('[')
                        ? settings.email.trim()
                        : 'c4reservation@gmail.com'
                    }`}
                    className="hover:text-[#174D3F] hover:underline"
                  >
                    {settings.email && !settings.email.startsWith('[')
                      ? settings.email
                      : 'c4reservation@gmail.com'}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5A625D]">Registered Office Address</dt>
                <dd className="mt-1 font-medium text-[#202622]">{settings.officeAddress}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5A625D]">Hours</dt>
                <dd className="mt-1 text-[#5A625D]">{settings.businessHours}</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7">
            {done ? (
              <div className="border border-[#E5E2D9] bg-white p-10">
                <CheckCircle2 className="h-9 w-9 text-[#174D3F]" strokeWidth={1.5} />
                <h2 className="mt-4 font-serif-display text-3xl text-[#174D3F]">Message Sent</h2>
                <p className="mt-3 text-sm text-[#5A625D]">
                  Thank you for contacting C4 Hospitality. Our team has received your message and will respond shortly.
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
                    <label htmlFor="ct-name" className="block text-xs font-medium text-[#202622]">Your Name *</label>
                    <input
                      id="ct-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="ct-email" className="block text-xs font-medium text-[#202622]">Email Address *</label>
                    <input
                      id="ct-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ct-phone" className="block text-xs font-medium text-[#202622]">Phone</label>
                    <input
                      id="ct-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="ct-subject" className="block text-xs font-medium text-[#202622]">Subject *</label>
                    <input
                      id="ct-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="ct-message" className="block text-xs font-medium text-[#202622]">Message *</label>
                  <textarea
                    id="ct-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1.5 w-full border border-[#D9D5CA] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#174D3F] px-7 py-3 text-sm font-semibold text-[#F7F4ED] hover:bg-[#123C32] disabled:opacity-60"
                >
                  {submitting ? 'Sending…' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
