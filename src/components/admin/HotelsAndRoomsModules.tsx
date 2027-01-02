import React, { useState } from 'react';
import {
  deleteHotel,
  deleteRoomCategory,
  saveHotel,
  saveRoomCategory,
  saveRoomInventory,
} from '../../lib/db';
import { uploadValidatedAsset } from '../../lib/supabase';
import { slugify } from '../../utils/hospitality';
import type { Hotel, RoomCategory, RoomInventory } from '../../types/hospitality';

export function HotelManagementModule({
  hotels,
  isAdmin,
  onInitializePortfolio,
  onRefresh,
}: {
  hotels: Hotel[];
  isAdmin: boolean;
  onInitializePortfolio: () => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Partial<Hotel> | null>(null);
  const [amenitiesText, setAmenitiesText] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [mealPlansText, setMealPlansText] = useState('EP, CP, MAP, AP');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleHotelImageUpload = async (file: File, target: 'cover' | 'gallery') => {
    if (!editing) return;
    setUploading(true);
    try {
      const folder = slugify(editing.slug || editing.name || 'property');
      const res = await uploadValidatedAsset('hotel-images', folder, file);
      if (res.publicUrl) {
        if (target === 'cover') {
          setEditing({ ...editing, coverImage: res.publicUrl });
          setNotice('Cover image uploaded to Supabase Storage.');
        } else {
          setGalleryText((prev) => (prev.trim() ? `${prev.trim()}\n${res.publicUrl}` : res.publicUrl!));
          setNotice('Gallery image uploaded and appended.');
        }
      }
    } catch (err) {
      setNotice(`Upload failed: ${err instanceof Error ? err.message : 'Unable to upload image.'}`);
    } finally {
      setUploading(false);
    }
  };

  const openEdit = (hotel?: Hotel) => {
    setNotice('');
    if (hotel) {
      setEditing({ ...hotel });
      setAmenitiesText((hotel.amenities || []).join(', '));
      setGalleryText((hotel.gallery || []).join('\n'));
      setMealPlansText((hotel.mealPlans || ['EP', 'CP', 'MAP', 'AP']).join(', '));
    } else {
      setEditing({
        name: '',
        slug: '',
        location: '',
        city: '',
        region: 'Sikkim',
        country: 'India',
        shortDescription: '',
        description: '',
        coverImage: '',
        checkInTime: '',
        checkOutTime: '',
        contactName: '',
        contactPhone: '',
        contactEmail: '',
        mapQuery: '',
        mapEmbedUrl: '',
        isActive: true,
        displayOrder: hotels.length + 1,
      });
      setAmenitiesText('');
      setGalleryText('');
      setMealPlansText('EP, CP, MAP, AP');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name || !editing.location) return;
    setSaving(true);
    try {
      const slug = editing.slug || slugify(editing.name);
      await saveHotel({
        id: editing.id || slug,
        slug,
        name: editing.name,
        location: editing.location,
        city: editing.city || editing.location.split(',')[0].trim(),
        region: editing.region || 'Sikkim',
        country: editing.country || 'India',
        shortDescription: editing.shortDescription,
        description: editing.description,
        coverImage: editing.coverImage,
        gallery: galleryText.split('\n').map((s) => s.trim()).filter(Boolean),
        amenities: amenitiesText.split(',').map((s) => s.trim()).filter(Boolean),
        mealPlans: mealPlansText.split(',').map((s) => s.trim()).filter(Boolean),
        checkInTime: editing.checkInTime,
        checkOutTime: editing.checkOutTime,
        contactName: editing.contactName,
        contactPhone: editing.contactPhone,
        contactEmail: editing.contactEmail,
        mapQuery: editing.mapQuery || editing.location,
        mapEmbedUrl: editing.mapEmbedUrl,
        isActive: editing.isActive ?? true,
        displayOrder: editing.displayOrder ?? hotels.length + 1,
      });
      setNotice('Hotel saved successfully.');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setNotice(`Error: ${err instanceof Error ? err.message : 'Unable to save'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && <div className="border border-[#D4B569] bg-white px-4 py-3 text-sm text-[#182B52]">{notice}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5A625D]">
          Manage existing properties or add unlimited new hotels to the C4 Hospitality portfolio.
        </p>
        {isAdmin && (
          <div className="flex gap-2">
            {hotels.length === 0 && (
              <button
                type="button"
                onClick={onInitializePortfolio}
                className="border border-[#182B52] px-4 py-2 text-xs font-semibold text-[#182B52]"
              >
                Initialize 3 Default Hotels
              </button>
            )}
            <button
              type="button"
              onClick={() => openEdit()}
              className="bg-[#182B52] px-4 py-2 text-xs font-semibold text-[#F7F4ED]"
            >
              Add New Hotel
            </button>
          </div>
        )}
      </div>

      {editing && (
        <form onSubmit={handleSave} className="border border-[#182B52] bg-white p-6 space-y-4">
          <h2 className="font-serif-display text-2xl text-[#182B52]">
            {editing.id ? `Edit ${editing.name}` : 'Add Hotel Property'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <input required placeholder="Hotel Name *" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="URL Slug (auto if blank)" value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input required placeholder="Full Location *" value={editing.location || ''} onChange={(e) => setEditing({ ...editing, location: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="City" value={editing.city || ''} onChange={(e) => setEditing({ ...editing, city: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Region / State" value={editing.region || ''} onChange={(e) => setEditing({ ...editing, region: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Country" value={editing.country || 'India'} onChange={(e) => setEditing({ ...editing, country: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Check-in Time" value={editing.checkInTime || ''} onChange={(e) => setEditing({ ...editing, checkInTime: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Check-out Time" value={editing.checkOutTime || ''} onChange={(e) => setEditing({ ...editing, checkOutTime: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input type="number" placeholder="Display Order" value={editing.displayOrder ?? 1} onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            <div className="sm:col-span-2 flex flex-wrap gap-2 items-center">
              <input placeholder="Cover Image URL" value={editing.coverImage || ''} onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })} className="flex-1 min-w-[200px] border border-[#D9D5CA] px-3 py-2 text-xs" />
              <label className="cursor-pointer border border-[#182B52] px-3 py-2 text-xs font-semibold text-[#182B52] hover:bg-[#F7F4ED]">
                {uploading ? 'Uploading…' : 'Upload Cover'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleHotelImageUpload(f, 'cover');
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={editing.isActive ?? true} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
              Active on public website
            </label>
            <input placeholder="Property Contact Name" value={editing.contactName || ''} onChange={(e) => setEditing({ ...editing, contactName: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Property Contact Phone" value={editing.contactPhone || ''} onChange={(e) => setEditing({ ...editing, contactPhone: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Property Contact Email" value={editing.contactEmail || ''} onChange={(e) => setEditing({ ...editing, contactEmail: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs" />
            <input placeholder="Google Maps Embed URL (optional)" value={editing.mapEmbedUrl || ''} onChange={(e) => setEditing({ ...editing, mapEmbedUrl: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs sm:col-span-3" />
          </div>
          <textarea rows={2} placeholder="Short description (for listing cards)" value={editing.shortDescription || ''} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} className="w-full border border-[#D9D5CA] px-3 py-2 text-xs" />
          <textarea rows={4} placeholder="Full hotel description" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full border border-[#D9D5CA] px-3 py-2 text-xs" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] text-[#5A625D]">Amenities (comma-separated)</label>
              <input value={amenitiesText} onChange={(e) => setAmenitiesText(e.target.value)} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Meal Plans (comma-separated)</label>
              <input value={mealPlansText} onChange={(e) => setMealPlansText(e.target.value)} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-[11px] text-[#5A625D]">Gallery Image URLs (one per line)</label>
              <label className="cursor-pointer text-[11px] font-semibold text-[#182B52] hover:underline">
                {uploading ? 'Uploading…' : '+ Upload Gallery Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleHotelImageUpload(f, 'gallery');
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <textarea rows={3} value={galleryText} onChange={(e) => setGalleryText(e.target.value)} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs font-mono" />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="bg-[#182B52] px-6 py-2 text-xs font-semibold text-[#F7F4ED]">
              {saving ? 'Saving…' : 'Save Hotel'}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="border border-[#E5E2D9] px-5 py-2 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Hotel Name</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {hotels.map((h) => (
              <tr key={h.id}>
                <td className="px-4 py-3 font-medium text-[#182B52]">{h.name}</td>
                <td className="px-4 py-3">{h.location}</td>
                <td className="px-4 py-3 font-mono text-[#5A625D]">{h.slug}</td>
                <td className="px-4 py-3">{h.isActive ? 'Active' : 'Inactive'}</td>
                <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                  {isAdmin && (
                    <>
                      <button type="button" onClick={() => openEdit(h)} className="font-semibold text-[#182B52] hover:underline">
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Delete ${h.name}?`)) return;
                          await deleteHotel(h.id, h.name);
                          await onRefresh();
                        }}
                        className="text-[#9B2C2C] hover:underline"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RoomManagementModule({
  hotels,
  rooms,
  isAdmin,
  onRefresh,
}: {
  hotels: Hotel[];
  rooms: RoomCategory[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Partial<RoomCategory> | null>(null);
  const [amenitiesText, setAmenitiesText] = useState('');
  const [imagesText, setImagesText] = useState('');
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleRoomImageUpload = async (file: File) => {
    if (!editing) return;
    setUploading(true);
    try {
      const folder = slugify(editing.name || 'room');
      const res = await uploadValidatedAsset('room-images', folder, file);
      if (res.publicUrl) {
        setImagesText((prev) => (prev.trim() ? `${prev.trim()}\n${res.publicUrl}` : res.publicUrl!));
        setNotice('Room photo uploaded to Supabase Storage.');
      }
    } catch (err) {
      setNotice(`Upload failed: ${err instanceof Error ? err.message : 'Unable to upload room photo.'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.hotelId || !editing.name) return;
    await saveRoomCategory({
      id: editing.id,
      hotelId: editing.hotelId,
      name: editing.name,
      description: editing.description,
      totalInventory: Number(editing.totalInventory) || 0,
      maxOccupancy: Number(editing.maxOccupancy) || 2,
      adultCapacity: Number(editing.adultCapacity) || 2,
      childCapacity: Number(editing.childCapacity) || 0,
      extraBedAvailable: Boolean(editing.extraBedAvailable),
      amenities: amenitiesText.split(',').map((s) => s.trim()).filter(Boolean),
      images: imagesText.split('\n').map((s) => s.trim()).filter(Boolean),
      isActive: editing.isActive ?? true,
    });
    setNotice('Room category saved.');
    setEditing(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {notice && <div className="border border-[#D4B569] bg-white px-4 py-3 text-sm text-[#182B52]">{notice}</div>}
      <div className="flex justify-between items-center">
        <p className="text-sm text-[#5A625D]">Define verified room types, capacities, and amenities per hotel.</p>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditing({
                hotelId: hotels[0]?.id || '',
                name: '',
                totalInventory: 1,
                maxOccupancy: 2,
                adultCapacity: 2,
                childCapacity: 0,
                extraBedAvailable: false,
                isActive: true,
              });
              setAmenitiesText('');
              setImagesText('');
            }}
            className="bg-[#182B52] px-4 py-2 text-xs font-semibold text-[#F7F4ED]"
          >
            Add Room Category
          </button>
        )}
      </div>

      {editing && (
        <form onSubmit={handleSave} className="border border-[#182B52] bg-white p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <select required value={editing.hotelId || ''} onChange={(e) => setEditing({ ...editing, hotelId: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs">
              {hotels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <input required placeholder="Room Category Name *" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="border border-[#D9D5CA] px-3 py-2 text-xs sm:col-span-2" />
            <div>
              <label className="block text-[11px] text-[#5A625D]">Total Room Inventory</label>
              <input type="number" min={0} value={editing.totalInventory ?? 0} onChange={(e) => setEditing({ ...editing, totalInventory: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Max Occupancy</label>
              <input type="number" min={1} value={editing.maxOccupancy ?? 2} onChange={(e) => setEditing({ ...editing, maxOccupancy: Number(e.target.value) })} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[#5A625D]">Adults / Children Capacity</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input type="number" min={1} value={editing.adultCapacity ?? 2} onChange={(e) => setEditing({ ...editing, adultCapacity: Number(e.target.value) })} className="border border-[#D9D5CA] px-2 py-2 text-xs tabular-nums" />
                <input type="number" min={0} value={editing.childCapacity ?? 0} onChange={(e) => setEditing({ ...editing, childCapacity: Number(e.target.value) })} className="border border-[#D9D5CA] px-2 py-2 text-xs tabular-nums" />
              </div>
            </div>
          </div>
          <textarea rows={2} placeholder="Room description" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full border border-[#D9D5CA] px-3 py-2 text-xs" />
          <input placeholder="Room amenities (comma-separated)" value={amenitiesText} onChange={(e) => setAmenitiesText(e.target.value)} className="w-full border border-[#D9D5CA] px-3 py-2 text-xs" />
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-[11px] text-[#5A625D]">Room image URLs (one per line)</label>
              <label className="cursor-pointer text-[11px] font-semibold text-[#182B52] hover:underline">
                {uploading ? 'Uploading…' : '+ Upload Room Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleRoomImageUpload(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <textarea rows={2} placeholder="Room image URLs (one per line)" value={imagesText} onChange={(e) => setImagesText(e.target.value)} className="mt-1 w-full border border-[#D9D5CA] px-3 py-2 text-xs font-mono" />
          </div>
          <div className="flex flex-wrap gap-6 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(editing.extraBedAvailable)} onChange={(e) => setEditing({ ...editing, extraBedAvailable: e.target.checked })} /> Extra bed available</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={editing.isActive ?? true} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} /> Visible on hotel page</label>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="bg-[#182B52] px-5 py-2 text-xs font-semibold text-[#F7F4ED]">Save Room</button>
            <button type="button" onClick={() => setEditing(null)} className="border border-[#E5E2D9] px-5 py-2 text-xs">Cancel</button>
          </div>
        </form>
      )}

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Hotel</th>
              <th className="px-4 py-3">Room Category</th>
              <th className="px-4 py-3 text-right">Inventory</th>
              <th className="px-4 py-3 text-right">Occupancy</th>
              <th className="px-4 py-3">Extra Bed</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {rooms.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A625D]">No room categories added yet.</td></tr>
            ) : (
              rooms.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">{hotels.find((h) => h.id === r.hotelId)?.name || r.hotelId}</td>
                  <td className="px-4 py-3 font-medium text-[#182B52]">{r.name}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{r.totalInventory}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.maxOccupancy} ({r.adultCapacity}A / {r.childCapacity}C)</td>
                  <td className="px-4 py-3">{r.extraBedAvailable ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-3">{r.isActive ? 'Active' : 'Hidden'}</td>
                  <td className="px-4 py-3 text-right space-x-3">
                    {isAdmin && (
                      <>
                        <button type="button" onClick={() => { setEditing(r); setAmenitiesText((r.amenities || []).join(', ')); setImagesText((r.images || []).join('\n')); }} className="font-semibold text-[#182B52]">Edit</button>
                        <button type="button" onClick={async () => { if (!window.confirm(`Delete ${r.name}?`)) return; await deleteRoomCategory(r.id, r.name); await onRefresh(); }} className="text-[#9B2C2C]">Delete</button>
                      </>
                    )}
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

export function RoomInventoryModule({
  hotels,
  rooms,
  inventory,
  onRefresh,
}: {
  hotels: Hotel[];
  rooms: RoomCategory[];
  inventory: RoomInventory[];
  onRefresh: () => Promise<void>;
}) {
  const [hotelId, setHotelId] = useState(hotels[0]?.id || '');
  const [roomCategoryId, setRoomCategoryId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [totalRooms, setTotalRooms] = useState(0);
  const [blockedRooms, setBlockedRooms] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [notice, setNotice] = useState('');

  const hotelRooms = rooms.filter((r) => r.hotelId === hotelId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = hotels.find((x) => x.id === hotelId);
    const r = rooms.find((x) => x.id === roomCategoryId);
    if (!h || !r || !date) {
      setNotice('Select hotel, room category, and date.');
      return;
    }
    await saveRoomInventory({
      hotelId: h.id,
      hotelName: h.name,
      roomCategoryId: r.id,
      roomCategoryName: r.name,
      date,
      totalRooms: Number(totalRooms) || r.totalInventory,
      blockedRooms: Number(blockedRooms) || 0,
      remarks,
    });
    setNotice('Inventory record saved.');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {notice && <div className="border border-[#D4B569] bg-white px-4 py-3 text-sm text-[#182B52]">{notice}</div>}
      <form onSubmit={handleSave} className="border border-[#E5E2D9] bg-white p-6 space-y-4">
        <h2 className="font-serif-display text-2xl text-[#182B52]">Update Date-Wise Room Inventory</h2>
        <div className="grid gap-4 sm:grid-cols-5">
          <select value={hotelId} onChange={(e) => { setHotelId(e.target.value); setRoomCategoryId(''); }} className="border border-[#D9D5CA] px-3 py-2 text-xs">
            {hotels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <select value={roomCategoryId} onChange={(e) => {
            setRoomCategoryId(e.target.value);
            const found = rooms.find((r) => r.id === e.target.value);
            if (found) setTotalRooms(found.totalInventory);
          }} className="border border-[#D9D5CA] px-3 py-2 text-xs">
            <option value="">Select Room Category</option>
            {hotelRooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
          <input type="number" min={0} placeholder="Total" value={totalRooms} onChange={(e) => setTotalRooms(Number(e.target.value))} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
          <input type="number" min={0} placeholder="Blocked / Sold" value={blockedRooms} onChange={(e) => setBlockedRooms(Number(e.target.value))} className="border border-[#D9D5CA] px-3 py-2 text-xs tabular-nums" />
        </div>
        <div className="flex gap-3">
          <input placeholder="Operational remarks (optional)" value={remarks} onChange={(e) => setRemarks(e.target.value)} className="flex-1 border border-[#D9D5CA] px-3 py-2 text-xs" />
          <button type="submit" className="bg-[#182B52] px-5 py-2 text-xs font-semibold text-[#F7F4ED]">Save Allocation</button>
        </div>
      </form>

      <div className="border border-[#E5E2D9] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E2D9] bg-[#F7F4ED] font-semibold text-[#5A625D]">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Hotel</th>
              <th className="px-4 py-3">Room Category</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Blocked</th>
              <th className="px-4 py-3 text-right">Available</th>
              <th className="px-4 py-3">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2D9]">
            {inventory.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A625D]">No date-wise inventory records yet.</td></tr>
            ) : (
              inventory.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-3 tabular-nums font-mono">{inv.date}</td>
                  <td className="px-4 py-3">{inv.hotelName || inv.hotelId}</td>
                  <td className="px-4 py-3">{inv.roomCategoryName || inv.roomCategoryId}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{inv.totalRooms}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{inv.blockedRooms}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#182B52]">{Math.max(0, inv.totalRooms - inv.blockedRooms)}</td>
                  <td className="px-4 py-3 text-[#5A625D]">{inv.remarks || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
