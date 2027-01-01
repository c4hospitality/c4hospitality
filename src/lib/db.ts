import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_PAGE_CONTENT,
  DEFAULT_SITE_SETTINGS,
  INITIAL_HOTELS,
} from './seedData';
import type {
  AuditLog,
  Booking,
  ContactMessage,
  Customer,
  Enquiry,
  Hotel,
  HotelRate,
  InternalNote,
  PartnerEnquiry,
  Payment,
  RoomCategory,
  RoomInventory,
  SitePageContent,
  SiteSettings,
  StaffProfile,
} from '../types/hospitality';
import {
  calculatePaymentSummary,
  formatBookingRef,
  generateEnquiryReference,
  getNextBookingSequence,
} from '../utils/hospitality';

function removeUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const cleaned: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key as keyof T] = value as T[keyof T];
    }
  }
  return cleaned;
}

export async function logAudit(
  action: string,
  entityType: string,
  summary: string,
  entityId?: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(
      collection(db, 'audit_logs'),
      removeUndefined({
        actorUid: user.uid,
        actorEmail: user.email || 'unknown',
        action: action.slice(0, 120),
        entityType: entityType.slice(0, 80),
        entityId: entityId?.slice(0, 128),
        summary: summary.slice(0, 500),
        createdAt: serverTimestamp(),
      }),
    );
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

// ---------- Public Reads ----------
export async function fetchPublicHotels(): Promise<Hotel[]> {
  try {
    const q = query(
      collection(db, 'hotels'),
      where('isActive', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    if (snap.empty) return INITIAL_HOTELS;
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Hotel, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch {
    return INITIAL_HOTELS;
  }
}

export async function fetchPublicHotelBySlug(slug: string): Promise<Hotel | null> {
  try {
    const q = query(
      collection(db, 'hotels'),
      where('slug', '==', slug),
      where('isActive', '==', true),
      limit(1),
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return { id: d.id, ...(d.data() as Omit<Hotel, 'id'>) };
    }
  } catch {
    // fallback below
  }
  return INITIAL_HOTELS.find((h) => h.slug === slug) ?? null;
}

export async function fetchPublicRoomCategories(hotelId?: string): Promise<RoomCategory[]> {
  try {
    const q = hotelId
      ? query(
          collection(db, 'room_categories'),
          where('hotelId', '==', hotelId),
          where('isActive', '==', true),
          limit(50),
        )
      : query(
          collection(db, 'room_categories'),
          where('isActive', '==', true),
          limit(100),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoomCategory, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'website_content', 'settings'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchSitePageContent(): Promise<SitePageContent> {
  try {
    const snap = await getDoc(doc(db, 'website_content', 'pages'));
    if (!snap.exists()) return DEFAULT_PAGE_CONTENT;
    return { ...DEFAULT_PAGE_CONTENT, ...(snap.data() as Partial<SitePageContent>) };
  } catch {
    return DEFAULT_PAGE_CONTENT;
  }
}

// ---------- Public Form Submissions ----------
export async function submitReservationEnquiry(payload: {
  customerName: string;
  mobileNumber: string;
  whatsappNumber?: string;
  email: string;
  hotelId: string;
  hotelName: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  rooms: number;
  roomCategory?: string;
  mealPlan?: string;
  specialRequests?: string;
}): Promise<{ id: string; referenceNumber: string }> {
  const referenceNumber = generateEnquiryReference();
  const docData = removeUndefined({
    referenceNumber,
    customerName: payload.customerName.trim().slice(0, 160),
    mobileNumber: payload.mobileNumber.trim().slice(0, 40),
    whatsappNumber: payload.whatsappNumber?.trim() ? payload.whatsappNumber.trim().slice(0, 40) : undefined,
    email: payload.email.trim().slice(0, 200),
    hotelId: payload.hotelId,
    hotelName: payload.hotelName.trim().slice(0, 160),
    checkIn: payload.checkIn,
    checkOut: payload.checkOut,
    adults: Math.max(1, Math.min(50, Math.floor(payload.adults))),
    children: Math.max(0, Math.min(30, Math.floor(payload.children))),
    rooms: Math.max(1, Math.min(50, Math.floor(payload.rooms))),
    roomCategory: payload.roomCategory?.trim() ? payload.roomCategory.trim().slice(0, 160) : undefined,
    mealPlan: payload.mealPlan?.trim() ? payload.mealPlan.trim().slice(0, 60) : undefined,
    specialRequests: payload.specialRequests?.trim() ? payload.specialRequests.trim().slice(0, 1500) : undefined,
    status: 'New',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    const ref = await addDoc(collection(db, 'enquiries'), docData);
    return { id: ref.id, referenceNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'enquiries');
  }
}

export async function submitPartnerEnquiry(payload: {
  propertyName: string;
  location: string;
  ownerName: string;
  phone: string;
  email: string;
  roomCount?: number;
  message?: string;
}): Promise<string> {
  try {
    const ref = await addDoc(
      collection(db, 'partner_enquiries'),
      removeUndefined({
        propertyName: payload.propertyName.trim().slice(0, 160),
        location: payload.location.trim().slice(0, 200),
        ownerName: payload.ownerName.trim().slice(0, 160),
        phone: payload.phone.trim().slice(0, 40),
        email: payload.email.trim().slice(0, 200),
        roomCount: payload.roomCount && payload.roomCount > 0 ? Math.min(2000, Math.floor(payload.roomCount)) : undefined,
        message: payload.message?.trim() ? payload.message.trim().slice(0, 2000) : undefined,
        status: 'New',
        createdAt: serverTimestamp(),
      }),
    );
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'partner_enquiries');
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<string> {
  try {
    const ref = await addDoc(
      collection(db, 'contact_messages'),
      removeUndefined({
        name: payload.name.trim().slice(0, 160),
        email: payload.email.trim().slice(0, 200),
        phone: payload.phone?.trim() ? payload.phone.trim().slice(0, 40) : undefined,
        subject: payload.subject.trim().slice(0, 160),
        message: payload.message.trim().slice(0, 2000),
        status: 'New',
        createdAt: serverTimestamp(),
      }),
    );
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'contact_messages');
  }
}

// ---------- Admin Initialization (Idempotent Seed) ----------
export async function initializeDefaultPortfolio(): Promise<void> {
  try {
    for (const h of INITIAL_HOTELS) {
      const ref = doc(db, 'hotels', h.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const { id: _id, ...data } = h;
        await setDoc(ref, {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    const settingsRef = doc(db, 'website_content', 'settings');
    if (!(await getDoc(settingsRef)).exists()) {
      await setDoc(settingsRef, { ...DEFAULT_SITE_SETTINGS, updatedAt: serverTimestamp() });
    }
    const pagesRef = doc(db, 'website_content', 'pages');
    if (!(await getDoc(pagesRef)).exists()) {
      await setDoc(pagesRef, { ...DEFAULT_PAGE_CONTENT, updatedAt: serverTimestamp() });
    }
    await logAudit('initialize_portfolio', 'hotel', 'Initialized 3 default portfolio hotels and editable site defaults.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'hotels');
  }
}

// ---------- Admin / Staff Reads & CRUD ----------
export async function fetchAllHotelsAdmin(): Promise<Hotel[]> {
  try {
    const snap = await getDocs(query(collection(db, 'hotels'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Hotel, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'hotels');
  }
}

export async function saveHotel(hotel: Partial<Hotel> & { id?: string; slug: string; name: string; location: string; city: string; region: string; country: string; isActive: boolean; displayOrder: number }): Promise<string> {
  const id = hotel.id || hotel.slug;
  const payload = removeUndefined({
    slug: hotel.slug,
    name: hotel.name,
    location: hotel.location,
    city: hotel.city,
    region: hotel.region,
    country: hotel.country,
    shortDescription: hotel.shortDescription ?? '',
    description: hotel.description ?? '',
    coverImage: hotel.coverImage ?? '',
    gallery: hotel.gallery ?? [],
    amenities: hotel.amenities ?? [],
    mealPlans: hotel.mealPlans ?? [],
    checkInTime: hotel.checkInTime ?? '',
    checkOutTime: hotel.checkOutTime ?? '',
    contactName: hotel.contactName ?? '',
    contactPhone: hotel.contactPhone ?? '',
    contactEmail: hotel.contactEmail ?? '',
    mapQuery: hotel.mapQuery ?? hotel.location,
    mapEmbedUrl: hotel.mapEmbedUrl ?? '',
    isActive: hotel.isActive,
    displayOrder: Number(hotel.displayOrder) || 0,
    updatedAt: serverTimestamp(),
  });
  try {
    const ref = doc(db, 'hotels', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
      await logAudit('update_hotel', 'hotel', `Updated hotel ${hotel.name}`, id);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      await logAudit('create_hotel', 'hotel', `Created hotel ${hotel.name}`, id);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `hotels/${id}`);
  }
}

export async function deleteHotel(id: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'hotels', id));
    await logAudit('delete_hotel', 'hotel', `Deleted hotel ${name}`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `hotels/${id}`);
  }
}

export async function fetchAllRoomCategoriesAdmin(): Promise<RoomCategory[]> {
  try {
    const snap = await getDocs(query(collection(db, 'room_categories'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoomCategory, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'room_categories');
  }
}

export async function saveRoomCategory(room: Omit<RoomCategory, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<string> {
  const payload = removeUndefined({
    hotelId: room.hotelId,
    name: room.name.trim(),
    description: room.description ?? '',
    totalInventory: Math.max(0, Math.floor(room.totalInventory)),
    maxOccupancy: Math.max(1, Math.floor(room.maxOccupancy)),
    adultCapacity: Math.max(1, Math.floor(room.adultCapacity)),
    childCapacity: Math.max(0, Math.floor(room.childCapacity)),
    extraBedAvailable: Boolean(room.extraBedAvailable),
    images: room.images ?? [],
    amenities: room.amenities ?? [],
    isActive: Boolean(room.isActive),
    updatedAt: serverTimestamp(),
  });
  try {
    if (room.id) {
      await updateDoc(doc(db, 'room_categories', room.id), payload);
      await logAudit('update_room_category', 'room_category', `Updated room category ${room.name}`, room.id);
      return room.id;
    }
    const ref = await addDoc(collection(db, 'room_categories'), { ...payload, createdAt: serverTimestamp() });
    await logAudit('create_room_category', 'room_category', `Created room category ${room.name}`, ref.id);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'room_categories');
  }
}

export async function deleteRoomCategory(id: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'room_categories', id));
    await logAudit('delete_room_category', 'room_category', `Deleted room category ${name}`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `room_categories/${id}`);
  }
}

export async function fetchRoomInventory(): Promise<RoomInventory[]> {
  try {
    const snap = await getDocs(query(collection(db, 'room_inventory'), limit(300)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RoomInventory, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'room_inventory');
  }
}

export async function saveRoomInventory(inv: Omit<RoomInventory, 'id' | 'updatedAt'> & { id?: string }): Promise<string> {
  const id = inv.id || `${inv.hotelId}_${inv.roomCategoryId}_${inv.date}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await setDoc(
      doc(db, 'room_inventory', id),
      removeUndefined({
        hotelId: inv.hotelId,
        hotelName: inv.hotelName ?? '',
        roomCategoryId: inv.roomCategoryId,
        roomCategoryName: inv.roomCategoryName ?? '',
        date: inv.date,
        totalRooms: Math.max(0, Math.floor(inv.totalRooms)),
        blockedRooms: Math.max(0, Math.floor(inv.blockedRooms)),
        remarks: inv.remarks ?? '',
        updatedAt: serverTimestamp(),
      }),
    );
    await logAudit('save_inventory', 'room_inventory', `Updated inventory for ${inv.roomCategoryName || inv.roomCategoryId} on ${inv.date}`, id);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `room_inventory/${id}`);
  }
}

export async function fetchHotelRates(): Promise<HotelRate[]> {
  try {
    const snap = await getDocs(query(collection(db, 'hotel_rates'), limit(300)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HotelRate, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'hotel_rates');
  }
}

export async function saveHotelRate(rate: Omit<HotelRate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<string> {
  const payload = removeUndefined({
    hotelId: rate.hotelId,
    hotelName: rate.hotelName ?? '',
    roomCategoryId: rate.roomCategoryId || undefined,
    roomCategoryName: rate.roomCategoryName.trim(),
    season: rate.season.trim(),
    validFrom: rate.validFrom,
    validUntil: rate.validUntil,
    weekdayRate: Number(rate.weekdayRate) || 0,
    weekendRate: Number(rate.weekendRate) || 0,
    mealPlan: rate.mealPlan,
    extraBedRate: rate.extraBedRate !== undefined ? Number(rate.extraBedRate) : undefined,
    childWithBedRate: rate.childWithBedRate !== undefined ? Number(rate.childWithBedRate) : undefined,
    childWithoutBedRate: rate.childWithoutBedRate !== undefined ? Number(rate.childWithoutBedRate) : undefined,
    taxPercent: Number(rate.taxPercent) || 0,
    currency: rate.currency || 'INR',
    specialConditions: rate.specialConditions ?? '',
    remarks: rate.remarks ?? '',
    updatedAt: serverTimestamp(),
  });
  try {
    if (rate.id) {
      await updateDoc(doc(db, 'hotel_rates', rate.id), payload);
      await logAudit('update_b2b_rate', 'hotel_rate', `Updated B2B rate for ${rate.hotelName} - ${rate.roomCategoryName}`, rate.id);
      return rate.id;
    }
    const ref = await addDoc(collection(db, 'hotel_rates'), { ...payload, createdAt: serverTimestamp() });
    await logAudit('create_b2b_rate', 'hotel_rate', `Created B2B rate for ${rate.hotelName} - ${rate.roomCategoryName}`, ref.id);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'hotel_rates');
  }
}

export async function deleteHotelRate(id: string, summary: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'hotel_rates', id));
    await logAudit('delete_b2b_rate', 'hotel_rate', `Deleted B2B rate ${summary}`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `hotel_rates/${id}`);
  }
}

export async function fetchEnquiries(): Promise<Enquiry[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(250)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enquiry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export async function updateEnquiry(id: string, data: Partial<Enquiry>): Promise<void> {
  const { id: _id, createdAt: _c, referenceNumber: _r, ...rest } = data;
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      ...removeUndefined(rest),
      updatedAt: serverTimestamp(),
    });
    await logAudit('update_enquiry', 'enquiry', `Updated enquiry ${id}`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function deleteEnquiry(id: string, refNum: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'enquiries', id));
    await logAudit('delete_enquiry', 'enquiry', `Deleted enquiry ${refNum}`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `enquiries/${id}`);
  }
}

export async function fetchBookings(): Promise<Booking[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(250)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function createBooking(
  payload: Omit<Booking, 'id' | 'bookingRef' | 'balanceAmount' | 'paymentStatus' | 'createdAt' | 'updatedAt'>,
  existingBookings: Booking[],
): Promise<{ id: string; bookingRef: string }> {
  const year = new Date().getFullYear();
  const nextSeq = getNextBookingSequence(existingBookings.map((b) => b.bookingRef), year);
  const bookingRef = formatBookingRef(nextSeq, year);
  const summary = calculatePaymentSummary(
    payload.totalAmount,
    payload.advanceReceived > 0 ? [{ amount: payload.advanceReceived, paymentType: 'Advance' }] : [],
  );

  try {
    // Also upsert customer record for CRM continuity
    let customerId = payload.customerId;
    if (!customerId && payload.customerEmail) {
      const existingCust = await getDocs(
        query(collection(db, 'customers'), where('email', '==', payload.customerEmail), limit(1)),
      );
      if (!existingCust.empty) {
        customerId = existingCust.docs[0].id;
      } else {
        const custRef = await addDoc(
          collection(db, 'customers'),
          removeUndefined({
            name: payload.customerName,
            phone: payload.customerPhone,
            whatsapp: payload.customerWhatsapp || payload.customerPhone,
            email: payload.customerEmail,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        );
        customerId = custRef.id;
      }
    }

    const ref = await addDoc(
      collection(db, 'bookings'),
      removeUndefined({
        ...payload,
        customerId,
        bookingRef,
        balanceAmount: summary.balanceAmount,
        paymentStatus: summary.paymentStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    if (payload.advanceReceived > 0) {
      await addDoc(collection(db, 'payments'), {
        bookingId: ref.id,
        bookingRef,
        customerName: payload.customerName,
        hotelName: payload.hotelName,
        paymentType: 'Advance',
        amount: payload.advanceReceived,
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMode: 'Bank Transfer',
        transactionRef: 'Initial Advance',
        remarks: 'Recorded at booking creation',
        recordedBy: auth.currentUser?.email || 'admin',
        createdAt: serverTimestamp(),
      });
    }

    if (payload.enquiryId) {
      await updateDoc(doc(db, 'enquiries', payload.enquiryId), {
        status: 'Converted',
        convertedBookingId: ref.id,
        updatedAt: serverTimestamp(),
      });
    }

    await logAudit('create_booking', 'booking', `Created booking ${bookingRef} for ${payload.customerName}`, ref.id);
    return { id: ref.id, bookingRef };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'bookings');
  }
}

export async function updateBooking(id: string, data: Partial<Booking>): Promise<void> {
  const { id: _id, createdAt: _c, bookingRef: _b, ...rest } = data;
  try {
    await updateDoc(doc(db, 'bookings', id), {
      ...removeUndefined(rest),
      updatedAt: serverTimestamp(),
    });
    await logAudit('update_booking', 'booking', `Updated booking ${id}`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
  }
}

export async function deleteBooking(id: string, bookingRef: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bookings', id));
    await logAudit('delete_booking', 'booking', `Deleted booking ${bookingRef}`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bookings/${id}`);
  }
}

export async function fetchPayments(): Promise<Payment[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(300)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Payment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function recordPayment(
  payment: Omit<Payment, 'id' | 'createdAt' | 'recordedBy'>,
  booking: Booking,
  existingPaymentsForBooking: Payment[],
): Promise<string> {
  try {
    const ref = await addDoc(
      collection(db, 'payments'),
      removeUndefined({
        ...payment,
        amount: Number(payment.amount),
        recordedBy: auth.currentUser?.email || 'staff',
        createdAt: serverTimestamp(),
      }),
    );

    const updatedPayments = [...existingPaymentsForBooking, { amount: Number(payment.amount), paymentType: payment.paymentType }];
    const summary = calculatePaymentSummary(booking.totalAmount, updatedPayments);
    await updateDoc(doc(db, 'bookings', booking.id), {
      advanceReceived: summary.netReceived,
      balanceAmount: summary.balanceAmount,
      paymentStatus: summary.paymentStatus,
      updatedAt: serverTimestamp(),
    });
    await logAudit(
      'record_payment',
      'payment',
      `Recorded ${payment.paymentType} of ${payment.amount} for ${booking.bookingRef}`,
      ref.id,
    );
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'payments');
  }
}

export async function fetchCustomers(): Promise<Customer[]> {
  try {
    const snap = await getDocs(query(collection(db, 'customers'), limit(300)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customers');
  }
}

export async function saveCustomer(cust: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<string> {
  const payload = removeUndefined({
    name: cust.name.trim(),
    phone: cust.phone.trim(),
    whatsapp: cust.whatsapp?.trim() || undefined,
    email: cust.email.trim(),
    address: cust.address?.trim() || undefined,
    remarks: cust.remarks?.trim() || undefined,
    updatedAt: serverTimestamp(),
  });
  try {
    if (cust.id) {
      await updateDoc(doc(db, 'customers', cust.id), payload);
      await logAudit('update_customer', 'customer', `Updated customer ${cust.name}`, cust.id);
      return cust.id;
    }
    const ref = await addDoc(collection(db, 'customers'), { ...payload, createdAt: serverTimestamp() });
    await logAudit('create_customer', 'customer', `Created customer ${cust.name}`, ref.id);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'customers');
  }
}

export async function fetchNotes(parentCol: 'enquiries' | 'bookings', parentId: string): Promise<InternalNote[]> {
  try {
    const snap = await getDocs(
      query(collection(db, parentCol, parentId, 'notes'), orderBy('createdAt', 'desc'), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InternalNote, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${parentCol}/${parentId}/notes`);
  }
}

export async function addInternalNote(
  parentCol: 'enquiries' | 'bookings',
  parentId: string,
  content: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, parentCol, parentId, 'notes'), {
      authorUid: user.uid,
      authorName: user.displayName || user.email || 'Staff',
      content: content.trim().slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${parentCol}/${parentId}/notes`);
  }
}

export async function fetchProfiles(): Promise<StaffProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'profiles'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffProfile, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'profiles');
  }
}

export async function saveProfile(profile: Omit<StaffProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
  const ref = doc(db, 'profiles', profile.uid);
  try {
    const snap = await getDoc(ref);
    const payload = removeUndefined({
      uid: profile.uid,
      email: profile.email.trim(),
      displayName: profile.displayName.trim(),
      phone: profile.phone?.trim() || undefined,
      role: profile.role,
      isActive: profile.isActive,
      updatedAt: serverTimestamp(),
    });
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
    await logAudit('save_staff_profile', 'profile', `Saved ${profile.role} profile for ${profile.email}`, profile.uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${profile.uid}`);
  }
}

export async function fetchPartnerEnquiries(): Promise<PartnerEnquiry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'partner_enquiries'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PartnerEnquiry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'partner_enquiries');
  }
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_messages');
  }
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'audit_logs');
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'website_content', 'settings'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
    await logAudit('update_settings', 'website_content', 'Updated contact details and site settings', 'settings');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'website_content/settings');
  }
}

export async function saveSitePageContent(content: SitePageContent): Promise<void> {
  try {
    await setDoc(doc(db, 'website_content', 'pages'), {
      ...content,
      updatedAt: serverTimestamp(),
    });
    await logAudit('update_content', 'website_content', 'Updated website page content', 'pages');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'website_content/pages');
  }
}

export function formatTimestamp(value: unknown): string {
  if (!value) return '—';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString().slice(0, 10);
  }
  if (typeof value === 'string') return value.slice(0, 10);
  return '—';
}
