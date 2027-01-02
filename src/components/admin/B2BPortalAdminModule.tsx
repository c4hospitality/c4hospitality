import React, { useState } from 'react';
import { updateTravelAgentStatus } from '../../lib/db';
import type {
  ContactMessage,
  PartnerEnquiry,
  TravelAgent,
} from '../../types/hospitality';

interface B2BPortalAdminModuleProps {
  travelAgents: TravelAgent[];
  partnerEnquiries: PartnerEnquiry[];
  contactMessages: ContactMessage[];
  onRefresh: () => void;
}

export function B2BPortalAdminModule({
  travelAgents,
  partnerEnquiries,
  contactMessages,
  onRefresh,
}: B2BPortalAdminModuleProps) {
  const [tab, setTab] = useState<'agents' | 'partners' | 'contacts'>('agents');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleAgentStatus = async (
    id: string,
    status: TravelAgent['approvalStatus'],
    markupPercent?: number,
  ) => {
    setBusyId(id);
    setError('');
    try {
      await updateTravelAgentStatus(id, status, markupPercent);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update agent status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-2xl text-[#101D3A]">
            Agents, Hotel Partners &amp; Inbox
          </h2>
          <p className="text-xs text-[#575F59]">
            Approve B2B travel agencies, review hotel owner partnership submissions, and read website contact messages.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-6 border-b border-[#E3DDD0]">
        {(
          [
            { id: 'agents', label: 'Travel Agents', count: travelAgents.length },
            { id: 'partners', label: 'Hotel Partner Leads', count: partnerEnquiries.length },
            { id: 'contacts', label: 'Contact Messages', count: contactMessages.length },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`border-b-2 pb-3 text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'border-[#D4B569] text-[#101D3A]'
                : 'border-transparent text-[#575F59] hover:text-[#101D3A]'
            }`}
          >
            {item.label}{' '}
            <span className="ml-1 font-mono text-[11px] tabular-nums text-[#8F763B]">
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="border border-[#9B2C2C]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#9B2C2C]">
          {error}
        </div>
      )}

      {tab === 'agents' && (
        <div className="overflow-x-auto border border-[#E3DDD0] bg-white">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3DDD0] bg-[#F7F4ED]/60 text-[#575F59]">
                <th className="px-4 py-3 font-semibold">Agency</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Location / GST</th>
                <th className="px-4 py-3 font-semibold text-right">Markup %</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DDD0]">
              {travelAgents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#575F59]">
                    No travel agency applications recorded yet.
                  </td>
                </tr>
              ) : (
                travelAgents.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-medium text-[#101D3A]">{a.agencyName}</td>
                    <td className="px-4 py-3">
                      <p>{a.contactPerson}</p>
                      <p className="text-[11px] text-[#575F59]">
                        {a.email} · {a.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#575F59]">
                      {a.city || '—'} {a.gstNumber ? `· GST: ${a.gstNumber}` : ''}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{a.markupPercent}%</td>
                    <td className="px-4 py-3 capitalize font-medium">{a.approvalStatus}</td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {a.approvalStatus !== 'approved' && (
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => handleAgentStatus(a.id, 'approved', a.markupPercent)}
                          className="bg-[#101D3A] px-2.5 py-1 text-[11px] font-semibold text-[#F7F4ED] hover:bg-[#182B52] disabled:opacity-50"
                        >
                          Approve
                        </button>
                      )}
                      {a.approvalStatus !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => handleAgentStatus(a.id, 'rejected')}
                          className="border border-[#E3DDD0] px-2.5 py-1 text-[11px] font-semibold text-[#9B2C2C] disabled:opacity-50"
                        >
                          Reject
                        </button>
                      )}
                      {a.approvalStatus === 'approved' && (
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => handleAgentStatus(a.id, 'suspended')}
                          className="border border-[#E3DDD0] px-2.5 py-1 text-[11px] font-semibold text-[#575F59] disabled:opacity-50"
                        >
                          Suspend
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'partners' && (
        <div className="overflow-x-auto border border-[#E3DDD0] bg-white">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3DDD0] bg-[#F7F4ED]/60 text-[#575F59]">
                <th className="px-4 py-3 font-semibold">Hotel</th>
                <th className="px-4 py-3 font-semibold">Owner / Designation</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Rooms</th>
                <th className="px-4 py-3 font-semibold">Channels / Services</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DDD0]">
              {partnerEnquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#575F59]">
                    No hotel owner partnership submissions yet.
                  </td>
                </tr>
              ) : (
                partnerEnquiries.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#101D3A]">{p.propertyName}</p>
                      <p className="text-[11px] text-[#575F59]">{p.location}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{p.ownerName}</p>
                      <p className="text-[11px] text-[#575F59]">{p.designation || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-[#575F59]">
                      <p>{p.phone}</p>
                      <p>{p.email}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{p.roomCount ?? '—'}</td>
                    <td className="px-4 py-3 text-[#575F59] max-w-xs">
                      <p>{p.servicesRequired || '—'}</p>
                      {p.currentChannels && (
                        <p className="text-[11px] mt-0.5">Channels: {p.currentChannels}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">{p.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'contacts' && (
        <div className="divide-y divide-[#E3DDD0] border border-[#E3DDD0] bg-white">
          {contactMessages.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-[#575F59]">
              No contact messages yet.
            </p>
          ) : (
            contactMessages.map((m) => (
              <div key={m.id} className="p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#101D3A]">{m.subject}</p>
                  <span className="text-[#575F59]">{m.status}</span>
                </div>
                <p className="mt-1 text-[#575F59]">
                  From {m.name} · {m.email} {m.phone ? `· ${m.phone}` : ''}
                </p>
                <p className="mt-2.5 leading-relaxed text-[#202622]">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
