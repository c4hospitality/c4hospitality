import { isSupabaseConfigured, requireSupabase, supabase } from './supabase';
import { notifyNewWebsiteLead } from './notifications';
import {
  DEFAULT_PAGE_CONTENT,
  DEFAULT_SITE_SETTINGS,
  INITIAL_HOTELS,
} from './seedData';
import type {
  AgentAuthorizedRate,
  AppNotification,
  AuditLog,
  Booking,
  ContactMessage,
  Customer,
  Enquiry,
  Hotel,
  HotelRate,
  HotelSettlement,
  InternalNote,
  PartnerEnquiry,
  Payment,
  Quotation,
  RoomCategory,
  RoomInventory,
  SitePageContent,
  SiteSettings,
  StaffProfile,
  StaffRole,
  Testimonial,
  TravelAgent,
} from '../types/hospitality';
import {
  generateEnquiryReference,
} from '../utils/hospitality';

function mapHotel(r: Record<string, unknown>): Hotel {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    location: String(r.location),
    city: String(r.city),
    region: String(r.region),
    country: String(r.country || 'India'),
    shortDescription: (r.short_description as string) ?? '',
    description: (r.description as string) ?? '',
    coverImage: (r.cover_image as string) ?? '',
    gallery: Array.isArray(r.gallery) ? (r.gallery as string[]) : [],
    amenities: Array.isArray(r.amenities) ? (r.amenities as string[]) : [],
    mealPlans: Array.isArray(r.meal_plans) ? (r.meal_plans as string[]) : ['EP', 'CP', 'MAP', 'AP'],
    checkInTime: (r.check_in_time as string) ?? '',
    checkOutTime: (r.check_out_time as string) ?? '',
    contactName: (r.contact_name as string) ?? '',
    contactPhone: (r.contact_phone as string) ?? '',
    contactEmail: (r.contact_email as string) ?? '',
    mapQuery: (r.map_query as string) ?? '',
    mapEmbedUrl: (r.map_embed_url as string) ?? '',
    commissionPercent: Number(r.commission_percent ?? 15),
    isActive: Boolean(r.is_active),
    displayOrder: Number(r.display_order ?? 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapRoom(r: Record<string, unknown>): RoomCategory {
  return {
    id: String(r.id),
    hotelId: String(r.hotel_id),
    name: String(r.name),
    description: (r.description as string) ?? '',
    totalInventory: Number(r.total_inventory ?? 0),
    maxOccupancy: Number(r.max_occupancy ?? 2),
    adultCapacity: Number(r.adult_capacity ?? 2),
    childCapacity: Number(r.child_capacity ?? 0),
    extraBedAvailable: Boolean(r.extra_bed_available),
    images: Array.isArray(r.images) ? (r.images as string[]) : [],
    amenities: Array.isArray(r.amenities) ? (r.amenities as string[]) : [],
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapRate(r: Record<string, unknown>): HotelRate {
  const hotelJoin = r.hotels as { name?: string } | null | undefined;
  return {
    id: String(r.id),
    hotelId: String(r.hotel_id),
    hotelName: hotelJoin?.name ?? (r.hotel_name as string) ?? '',
    roomCategoryId: (r.room_id as string) || undefined,
    roomCategoryName: String(r.room_category_name),
    season: String(r.season),
    rateType: (r.rate_type as string) || 'B2B Supplier',
    validFrom: String(r.valid_from),
    validUntil: String(r.valid_until),
    singleRate: r.single_rate !== null && r.single_rate !== undefined ? Number(r.single_rate) : undefined,
    weekdayRate: Number(r.weekday_rate ?? 0),
    weekendRate: Number(r.weekend_rate ?? 0),
    tripleRate: r.triple_rate !== null && r.triple_rate !== undefined ? Number(r.triple_rate) : undefined,
    mealPlan: String(r.meal_plan),
    extraBedRate: r.extra_bed_rate !== null && r.extra_bed_rate !== undefined ? Number(r.extra_bed_rate) : undefined,
    adultSupplement:
      r.adult_supplement !== null && r.adult_supplement !== undefined ? Number(r.adult_supplement) : undefined,
    peakSupplement:
      r.peak_supplement !== null && r.peak_supplement !== undefined ? Number(r.peak_supplement) : undefined,
    galaDinnerSupplement:
      r.gala_dinner_supplement !== null && r.gala_dinner_supplement !== undefined
        ? Number(r.gala_dinner_supplement)
        : undefined,
    childWithBedRate:
      r.child_with_bed_rate !== null && r.child_with_bed_rate !== undefined
        ? Number(r.child_with_bed_rate)
        : undefined,
    childWithoutBedRate:
      r.child_without_bed_rate !== null && r.child_without_bed_rate !== undefined
        ? Number(r.child_without_bed_rate)
        : undefined,
    agentMarkupPercent: Number(r.agent_markup_percent ?? 10),
    taxPercent: Number(r.tax_percent ?? 0),
    currency: String(r.currency || 'INR'),
    blackoutDates: Array.isArray(r.blackout_dates) ? (r.blackout_dates as string[]) : [],
    specialConditions: (r.special_conditions as string) ?? '',
    remarks: (r.remarks as string) ?? '',
    approvalStatus: (r.approval_status as HotelRate['approvalStatus']) || 'approved',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapEnquiry(r: Record<string, unknown>): Enquiry {
  return {
    id: String(r.id),
    referenceNumber: String(r.reference_number),
    customerName: String(r.customer_name),
    mobileNumber: String(r.mobile_number),
    whatsappNumber: (r.whatsapp_number as string) || undefined,
    email: String(r.email),
    hotelId: String(r.hotel_id || ''),
    hotelName: String(r.hotel_name),
    checkIn: String(r.check_in),
    checkOut: String(r.check_out),
    adults: Number(r.adults ?? 2),
    children: Number(r.children ?? 0),
    rooms: Number(r.rooms ?? 1),
    roomCategory: (r.room_category as string) || undefined,
    mealPlan: (r.meal_plan as string) || undefined,
    specialRequests: (r.special_requests as string) || undefined,
    source: (r.source as string) || 'Website',
    status: String(r.status) as Enquiry['status'],
    assignedStaffId: (r.assigned_staff_id as string) || undefined,
    assignedStaffName: (r.assigned_staff_name as string) || undefined,
    followUpDate: (r.follow_up_date as string) || undefined,
    remarks: (r.remarks as string) || undefined,
    convertedBookingId: (r.converted_booking_id as string) || undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapBooking(r: Record<string, unknown>): Booking {
  return {
    id: String(r.id),
    bookingRef: String(r.booking_ref),
    enquiryId: (r.enquiry_id as string) || undefined,
    customerId: (r.customer_id as string) || undefined,
    customerName: String(r.customer_name),
    customerPhone: String(r.customer_phone),
    customerWhatsapp: (r.customer_whatsapp as string) || undefined,
    customerEmail: (r.customer_email as string) || undefined,
    hotelId: String(r.hotel_id || ''),
    hotelName: String(r.hotel_name),
    hotelLocation: (r.hotel_location as string) || undefined,
    roomId: (r.room_id as string) || undefined,
    checkIn: String(r.check_in),
    checkOut: String(r.check_out),
    roomCategory: (r.room_category as string) || undefined,
    rooms: Number(r.rooms ?? 1),
    adults: Number(r.adults ?? 2),
    children: Number(r.children ?? 0),
    mealPlan: (r.meal_plan as string) || undefined,
    b2bTariff: r.b2b_tariff !== null && r.b2b_tariff !== undefined ? Number(r.b2b_tariff) : undefined,
    totalAmount: Number(r.total_amount ?? 0),
    advanceReceived: Number(r.advance_received ?? 0),
    balanceAmount: Number(r.balance_amount ?? 0),
    commissionPercent: Number(r.commission_percent ?? 15),
    paymentStatus: String(r.payment_status) as Booking['paymentStatus'],
    bookingStatus: String(r.booking_status) as Booking['bookingStatus'],
    inclusions: (r.inclusions as string) || undefined,
    exclusions: (r.exclusions as string) || undefined,
    remarks: (r.remarks as string) || undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapPayment(r: Record<string, unknown>): Payment {
  return {
    id: String(r.id),
    bookingId: String(r.booking_id),
    bookingRef: String(r.booking_ref),
    customerName: (r.customer_name as string) || undefined,
    hotelName: (r.hotel_name as string) || undefined,
    paymentType: String(r.payment_type) as Payment['paymentType'],
    amount: Number(r.amount ?? 0),
    paymentDate: String(r.payment_date),
    paymentMode: String(r.payment_mode) as Payment['paymentMode'],
    transactionRef: (r.transaction_ref as string) || undefined,
    remarks: (r.remarks as string) || undefined,
    recordedBy: (r.recorded_by as string) || undefined,
    createdAt: r.created_at,
  };
}

export async function logAudit(
  action: string,
  entityType: string,
  summary: string,
  entityId?: string,
): Promise<void> {
  if (!supabase) return;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('activity_logs').insert({
      actor_id: user.id,
      actor_email: user.email || 'unknown',
      action: action.slice(0, 120),
      entity_type: entityType.slice(0, 80),
      entity_id: entityId?.slice(0, 128) ?? null,
      summary: summary.slice(0, 500),
    });
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}

// ---------- Public Reads ----------
export async function fetchPublicHotels(): Promise<Hotel[]> {
  if (!supabase) return INITIAL_HOTELS;
  try {
    const { data, error } = await supabase
      .from('hotels')
      .select('*')
      .eq('is_active', true)
      .eq('is_archived', false)
      .order('display_order', { ascending: true })
      .limit(50);
    if (error || !data || data.length === 0) return INITIAL_HOTELS;
    return data.map((r) => mapHotel(r as Record<string, unknown>));
  } catch {
    return INITIAL_HOTELS;
  }
}

export async function fetchPublicHotelBySlug(slug: string): Promise<Hotel | null> {
  if (supabase) {
    try {
      const { data } = await supabase
        .from('hotels')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .maybeSingle();
      if (data) return mapHotel(data as Record<string, unknown>);
    } catch {
      // fallback below
    }
  }
  return INITIAL_HOTELS.find((h) => h.slug === slug) ?? null;
}

export async function fetchPublicRoomCategories(hotelId?: string): Promise<RoomCategory[]> {
  if (!supabase) return [];
  try {
    let q = supabase.from('hotel_rooms').select('*').eq('is_active', true).limit(100);
    if (hotelId && /^[0-9a-f-]{36}$/i.test(hotelId)) {
      q = q.eq('hotel_id', hotelId);
    }
    const { data, error } = await q;
    if (error || !data) return [];
    return data.map((r) => mapRoom(r as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function fetchPublicTestimonials(): Promise<Testimonial[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .eq('is_approved', true)
      .order('display_order', { ascending: true })
      .limit(12);
    if (error || !data) return [];
    return data.map((r) => ({
      id: String(r.id),
      authorName: String(r.author_name),
      authorRole: String(r.author_role),
      organization: String(r.organization),
      quote: String(r.quote),
      isApproved: Boolean(r.is_approved),
      displayOrder: Number(r.display_order ?? 0),
    }));
  } catch {
    return [];
  }
}

function mapSiteSettingsRow(
  data: Record<string, unknown>,
  includeAdminFields = false,
): SiteSettings {
  const str = (key: string, fallback = '') => {
    const val = data[key];
    return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
  };
  return {
    companyName: str('company_name', DEFAULT_SITE_SETTINGS.companyName),
    tagline: str('tagline', DEFAULT_SITE_SETTINGS.tagline),
    supportingLine: str('supporting_line', DEFAULT_SITE_SETTINGS.supportingLine),
    phone: str('phone', DEFAULT_SITE_SETTINGS.phone),
    whatsappNumber: str('whatsapp_number', DEFAULT_SITE_SETTINGS.whatsappNumber),
    email: str('email', DEFAULT_SITE_SETTINGS.email),
    officeAddress: str('office_address', DEFAULT_SITE_SETTINGS.officeAddress),
    businessHours: str('business_hours', DEFAULT_SITE_SETTINGS.businessHours),
    instagramUrl: str('instagram_url', ''),
    facebookUrl: str('facebook_url', ''),
    linkedinUrl: str('linkedin_url', ''),
    notificationEmail: includeAdminFields
      ? str('notification_email', DEFAULT_SITE_SETTINGS.notificationEmail)
      : '',
    bookingPolicySummary: str('booking_policy_summary', DEFAULT_SITE_SETTINGS.bookingPolicySummary),
    cancellationPolicySummary: str(
      'cancellation_policy_summary',
      DEFAULT_SITE_SETTINGS.cancellationPolicySummary ?? '',
    ),
    paymentTermsSummary: str(
      'payment_terms_summary',
      DEFAULT_SITE_SETTINGS.paymentTermsSummary ?? '',
    ),
    defaultCommissionPercent: includeAdminFields && data.default_commission_percent !== undefined && data.default_commission_percent !== null
      ? Number(data.default_commission_percent)
      : DEFAULT_SITE_SETTINGS.defaultCommissionPercent,
  };
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (!supabase) return DEFAULT_SITE_SETTINGS;
  try {
    const { data, error } = await supabase
      .from('public_company_settings')
      .select('*')
      .maybeSingle();
    if (!error && data) {
      return mapSiteSettingsRow(data as Record<string, unknown>, false);
    }

    // Fallback to safe SECURITY DEFINER RPC (works even if the view uses security_invoker = true)
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_company_settings');
    const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    if (!rpcError && row) {
      return mapSiteSettingsRow(row as Record<string, unknown>, false);
    }

    return DEFAULT_SITE_SETTINGS;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchAdminSiteSettings(): Promise<SiteSettings> {
  if (!supabase) return DEFAULT_SITE_SETTINGS;
  try {
    const { data, error } = await supabase
      .from('company_settings')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!error && data) {
      return mapSiteSettingsRow(data as Record<string, unknown>, true);
    }
    return fetchSiteSettings();
  } catch {
    return fetchSiteSettings();
  }
}

export async function fetchSitePageContent(): Promise<SitePageContent> {
  if (!supabase) return DEFAULT_PAGE_CONTENT;
  try {
    const { data, error } = await supabase
      .from('website_content')
      .select('*')
      .eq('id', 'pages')
      .maybeSingle();
    if (error || !data) return DEFAULT_PAGE_CONTENT;
    return {
      heroHeadline: data.hero_headline || DEFAULT_PAGE_CONTENT.heroHeadline,
      heroSubheadline: data.hero_subheadline || DEFAULT_PAGE_CONTENT.heroSubheadline,
      aboutIntro: data.about_intro || DEFAULT_PAGE_CONTENT.aboutIntro,
      visionText: data.vision_text || DEFAULT_PAGE_CONTENT.visionText,
      missionText: data.mission_text || DEFAULT_PAGE_CONTENT.missionText,
      philosophyText: data.philosophy_text || DEFAULT_PAGE_CONTENT.philosophyText,
      servicesIntro: data.services_intro || DEFAULT_PAGE_CONTENT.servicesIntro,
      privacyPolicyText: data.privacy_policy_text || DEFAULT_PAGE_CONTENT.privacyPolicyText,
      termsText: data.terms_text || DEFAULT_PAGE_CONTENT.termsText,
      cancellationPolicyText:
        data.cancellation_policy_text || DEFAULT_PAGE_CONTENT.cancellationPolicyText,
      cookiePolicyText: data.cookie_policy_text || DEFAULT_PAGE_CONTENT.cookiePolicyText,
      updatedAt: data.updated_at,
    };
  } catch {
    return DEFAULT_PAGE_CONTENT;
  }
}

// ---------- Public Form Submissions ----------
function createClientUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Note: Public forms intentionally omit `.select()/.single()` so PostgREST does not
// append `RETURNING`, which would fail PostgreSQL SELECT RLS policies for anonymous visitors.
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
  const client = requireSupabase();
  const id = createClientUuid();
  const referenceNumber = generateEnquiryReference();
  const validHotelUuid = /^[0-9a-f-]{36}$/i.test(payload.hotelId) ? payload.hotelId : null;
  const { error } = await client.from('enquiries').insert({
    id,
    reference_number: referenceNumber,
    customer_name: payload.customerName.trim().slice(0, 160),
    mobile_number: payload.mobileNumber.trim().slice(0, 40),
    whatsapp_number: payload.whatsappNumber?.trim() || null,
    email: payload.email.trim().slice(0, 200),
    hotel_id: validHotelUuid,
    hotel_name: payload.hotelName.trim().slice(0, 160),
    check_in: payload.checkIn,
    check_out: payload.checkOut,
    adults: Math.max(1, Math.min(50, Math.floor(payload.adults))),
    children: Math.max(0, Math.min(30, Math.floor(payload.children))),
    rooms: Math.max(1, Math.min(50, Math.floor(payload.rooms))),
    room_category: payload.roomCategory?.trim() || null,
    meal_plan: payload.mealPlan?.trim() || null,
    special_requests: payload.specialRequests?.trim() || null,
    source: 'Website',
    status: 'New',
  });
  if (error) throw new Error(error.message || 'Unable to save enquiry.');
  void notifyNewWebsiteLead('enquiry', id);
  return { id, referenceNumber };
}

export async function submitPartnerEnquiry(payload: {
  propertyName: string;
  location: string;
  ownerName: string;
  designation?: string;
  phone: string;
  email: string;
  roomCount?: number;
  currentChannels?: string;
  servicesRequired?: string;
  message?: string;
}): Promise<string> {
  const client = requireSupabase();
  const id = createClientUuid();
  const { error } = await client.from('hotel_partners').insert({
    id,
    hotel_name: payload.propertyName.trim().slice(0, 160),
    location: payload.location.trim().slice(0, 200),
    contact_person: payload.ownerName.trim().slice(0, 160),
    designation: payload.designation?.trim() || null,
    phone: payload.phone.trim().slice(0, 40),
    email: payload.email.trim().slice(0, 200),
    room_count: payload.roomCount && payload.roomCount > 0 ? payload.roomCount : null,
    current_channels: payload.currentChannels?.trim() || null,
    services_required: payload.servicesRequired?.trim() || null,
    message: payload.message?.trim() || null,
    status: 'New',
  });
  if (error) throw new Error(error.message || 'Unable to submit partnership enquiry.');
  void notifyNewWebsiteLead('partner', id);
  return id;
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<string> {
  const client = requireSupabase();
  const id = createClientUuid();
  const { error } = await client.from('contact_messages').insert({
    id,
    name: payload.name.trim().slice(0, 160),
    email: payload.email.trim().slice(0, 200),
    phone: payload.phone?.trim() || null,
    subject: payload.subject.trim().slice(0, 160),
    message: payload.message.trim().slice(0, 2000),
    status: 'New',
  });
  if (error) throw new Error(error.message || 'Unable to send contact message.');
  void notifyNewWebsiteLead('contact', id);
  return id;
}

export async function submitTravelAgentApplication(payload: {
  agencyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  city?: string;
  gstNumber?: string;
  website?: string;
  notes?: string;
}): Promise<string> {
  const client = requireSupabase();
  const id = createClientUuid();
  const { data: { user } } = await client.auth.getUser();
  const { error } = await client.from('travel_agents').insert({
    id,
    profile_id: user?.id ?? null,
    agency_name: payload.agencyName.trim(),
    contact_person: payload.contactPerson.trim(),
    phone: payload.phone.trim(),
    email: payload.email.trim(),
    city: payload.city?.trim() || null,
    gst_number: payload.gstNumber?.trim() || null,
    website: payload.website?.trim() || null,
    notes: payload.notes?.trim() || null,
    approval_status: 'pending',
  });
  if (error) throw new Error(error.message || 'Unable to submit agency application.');
  void notifyNewWebsiteLead('b2b_agent', id);
  return id;
}

export async function fetchAgentAuthorizedRates(): Promise<AgentAuthorizedRate[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('agent_authorized_rates').select('*').limit(300);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    hotelId: String(r.hotel_id),
    hotelName: String(r.hotel_name),
    roomId: (r.room_id as string) || undefined,
    roomCategoryName: String(r.room_category_name),
    season: String(r.season),
    mealPlan: String(r.meal_plan),
    validFrom: String(r.valid_from),
    validUntil: String(r.valid_until),
    agentWeekdayRate: Number(r.agent_weekday_rate ?? 0),
    agentWeekendRate: Number(r.agent_weekend_rate ?? 0),
    agentExtraBedRate: r.agent_extra_bed_rate !== null ? Number(r.agent_extra_bed_rate) : undefined,
    taxPercent: Number(r.tax_percent ?? 0),
    currency: String(r.currency || 'INR'),
    specialConditions: (r.special_conditions as string) || '',
  }));
}

export async function fetchAgentOwnBookings(): Promise<Booking[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapBooking(r as Record<string, unknown>));
}

export async function fetchAgentOwnEnquiries(): Promise<Enquiry[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('enquiries')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapEnquiry(r as Record<string, unknown>));
}

// ---------- Admin Initialization (Idempotent Seed) ----------
export async function initializeDefaultPortfolio(): Promise<void> {
  const client = requireSupabase();
  for (const h of INITIAL_HOTELS) {
    await client.from('hotels').upsert(
      {
        slug: h.slug,
        name: h.name,
        location: h.location,
        city: h.city,
        region: h.region,
        country: h.country,
        short_description: h.shortDescription ?? '',
        description: h.description ?? '',
        cover_image: h.coverImage ?? '',
        gallery: h.gallery ?? [],
        amenities: h.amenities ?? [],
        meal_plans: h.mealPlans ?? ['EP', 'CP', 'MAP', 'AP'],
        check_in_time: h.checkInTime ?? '',
        check_out_time: h.checkOutTime ?? '',
        map_query: h.mapQuery ?? h.location,
        is_active: true,
        display_order: h.displayOrder,
      },
      { onConflict: 'slug' },
    );
  }
  await logAudit('initialize_portfolio', 'hotel', 'Synchronized default portfolio hotels in Supabase.');
}

// ---------- Admin / Staff Reads & CRUD ----------
export async function fetchAllHotelsAdmin(): Promise<Hotel[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('hotels')
    .select('*')
    .eq('is_archived', false)
    .order('display_order', { ascending: true })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapHotel(r as Record<string, unknown>));
}

export async function saveHotel(
  hotel: Partial<Hotel> & {
    id?: string;
    slug: string;
    name: string;
    location: string;
    city: string;
    region: string;
    country: string;
    isActive: boolean;
    displayOrder: number;
  },
): Promise<string> {
  const client = requireSupabase();
  const payload = {
    slug: hotel.slug,
    name: hotel.name,
    location: hotel.location,
    city: hotel.city,
    region: hotel.region,
    country: hotel.country,
    short_description: hotel.shortDescription ?? '',
    description: hotel.description ?? '',
    cover_image: hotel.coverImage ?? '',
    gallery: hotel.gallery ?? [],
    amenities: hotel.amenities ?? [],
    meal_plans: hotel.mealPlans ?? [],
    check_in_time: hotel.checkInTime ?? '',
    check_out_time: hotel.checkOutTime ?? '',
    contact_name: hotel.contactName ?? '',
    contact_phone: hotel.contactPhone ?? '',
    contact_email: hotel.contactEmail ?? '',
    map_query: hotel.mapQuery ?? hotel.location,
    map_embed_url: hotel.mapEmbedUrl ?? '',
    commission_percent: Number(hotel.commissionPercent ?? 15),
    is_active: hotel.isActive,
    display_order: Number(hotel.displayOrder) || 0,
  };
  if (hotel.id && /^[0-9a-f-]{36}$/i.test(hotel.id)) {
    const { error } = await client.from('hotels').update(payload).eq('id', hotel.id);
    if (error) throw new Error(error.message);
    await logAudit('update_hotel', 'hotel', `Updated hotel ${hotel.name}`, hotel.id);
    return hotel.id;
  }
  const { data, error } = await client.from('hotels').insert(payload).select('id').single();
  if (error || !data) throw new Error(error?.message || 'Unable to create hotel.');
  await logAudit('create_hotel', 'hotel', `Created hotel ${hotel.name}`, String(data.id));
  return String(data.id);
}

export async function deleteHotel(id: string, name: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('hotels').update({ is_archived: true, is_active: false }).eq('id', id);
  if (error) throw new Error(error.message);
  await logAudit('archive_hotel', 'hotel', `Archived hotel ${name}`, id);
}

export async function fetchAllRoomCategoriesAdmin(): Promise<RoomCategory[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('hotel_rooms').select('*').limit(200);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapRoom(r as Record<string, unknown>));
}

export async function saveRoomCategory(
  room: Omit<RoomCategory, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const client = requireSupabase();
  const payload = {
    hotel_id: room.hotelId,
    name: room.name.trim(),
    description: room.description ?? '',
    total_inventory: Math.max(0, Math.floor(room.totalInventory)),
    max_occupancy: Math.max(1, Math.floor(room.maxOccupancy)),
    adult_capacity: Math.max(1, Math.floor(room.adultCapacity)),
    child_capacity: Math.max(0, Math.floor(room.childCapacity)),
    extra_bed_available: Boolean(room.extraBedAvailable),
    images: room.images ?? [],
    amenities: room.amenities ?? [],
    is_active: Boolean(room.isActive),
  };
  if (room.id) {
    const { error } = await client.from('hotel_rooms').update(payload).eq('id', room.id);
    if (error) throw new Error(error.message);
    await logAudit('update_room', 'hotel_room', `Updated room category ${room.name}`, room.id);
    return room.id;
  }
  const { data, error } = await client.from('hotel_rooms').insert(payload).select('id').single();
  if (error || !data) throw new Error(error?.message || 'Unable to save room category.');
  await logAudit('create_room', 'hotel_room', `Created room category ${room.name}`, String(data.id));
  return String(data.id);
}

export async function deleteRoomCategory(id: string, name: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('hotel_rooms').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logAudit('delete_room', 'hotel_room', `Deleted room category ${name}`, id);
}

export async function fetchRoomInventory(): Promise<RoomInventory[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('room_inventory')
    .select('*, hotels(name), hotel_rooms(name)')
    .limit(300);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    hotelId: String(r.hotel_id),
    hotelName: (r.hotels as { name?: string } | null)?.name ?? '',
    roomCategoryId: String(r.room_id),
    roomCategoryName: (r.hotel_rooms as { name?: string } | null)?.name ?? '',
    date: String(r.inventory_date),
    totalRooms: Number(r.total_rooms ?? 0),
    confirmedRooms: Number(r.confirmed_rooms ?? 0),
    blockedRooms: Number(r.blocked_rooms ?? 0),
    maintenanceRooms: Number(r.maintenance_rooms ?? 0),
    remarks: (r.remarks as string) ?? '',
    updatedAt: r.updated_at,
  }));
}

export async function saveRoomInventory(
  inv: Omit<RoomInventory, 'id' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('room_inventory')
    .upsert(
      {
        hotel_id: inv.hotelId,
        room_id: inv.roomCategoryId,
        inventory_date: inv.date,
        total_rooms: Math.max(0, Math.floor(inv.totalRooms)),
        blocked_rooms: Math.max(0, Math.floor(inv.blockedRooms)),
        remarks: inv.remarks ?? '',
      },
      { onConflict: 'room_id,inventory_date' },
    )
    .select('id')
    .single();
  if (error || !data) throw new Error(error?.message || 'Unable to save inventory.');
  await logAudit('save_inventory', 'room_inventory', `Updated inventory on ${inv.date}`, String(data.id));
  return String(data.id);
}

export async function fetchHotelRates(): Promise<HotelRate[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('hotel_rates')
    .select('*, hotels(name)')
    .order('valid_from', { ascending: false })
    .limit(300);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapRate(r as Record<string, unknown>));
}

export async function saveHotelRate(
  rate: Omit<HotelRate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const client = requireSupabase();
  const payload = {
    hotel_id: rate.hotelId,
    room_id: rate.roomCategoryId || null,
    room_category_name: rate.roomCategoryName.trim(),
    season: rate.season.trim(),
    rate_type: rate.rateType || 'B2B Supplier',
    valid_from: rate.validFrom,
    valid_until: rate.validUntil,
    single_rate: Number(rate.singleRate ?? rate.weekdayRate) || 0,
    weekday_rate: Number(rate.weekdayRate) || 0,
    weekend_rate: Number(rate.weekendRate) || 0,
    triple_rate: rate.tripleRate !== undefined ? Number(rate.tripleRate) : null,
    meal_plan: rate.mealPlan,
    extra_bed_rate: rate.extraBedRate !== undefined ? Number(rate.extraBedRate) : null,
    adult_supplement: rate.adultSupplement !== undefined ? Number(rate.adultSupplement) : null,
    peak_supplement: rate.peakSupplement !== undefined ? Number(rate.peakSupplement) : null,
    gala_dinner_supplement: rate.galaDinnerSupplement !== undefined ? Number(rate.galaDinnerSupplement) : null,
    child_with_bed_rate: rate.childWithBedRate !== undefined ? Number(rate.childWithBedRate) : null,
    child_without_bed_rate: rate.childWithoutBedRate !== undefined ? Number(rate.childWithoutBedRate) : null,
    agent_markup_percent: Number(rate.agentMarkupPercent ?? 10),
    tax_percent: Number(rate.taxPercent) || 0,
    currency: rate.currency || 'INR',
    blackout_dates: rate.blackoutDates ?? [],
    special_conditions: rate.specialConditions ?? '',
    remarks: rate.remarks ?? '',
    approval_status: rate.approvalStatus || 'approved',
  };
  if (rate.id) {
    const { error } = await client.from('hotel_rates').update(payload).eq('id', rate.id);
    if (error) throw new Error(error.message);
    await logAudit('update_b2b_rate', 'hotel_rate', `Updated B2B rate ${rate.roomCategoryName}`, rate.id);
    return rate.id;
  }
  const { data, error } = await client.from('hotel_rates').insert(payload).select('id').single();
  if (error || !data) throw new Error(error?.message || 'Unable to save B2B rate.');
  await logAudit('create_b2b_rate', 'hotel_rate', `Created B2B rate ${rate.roomCategoryName}`, String(data.id));
  return String(data.id);
}

export async function deleteHotelRate(id: string, summary: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('hotel_rates').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logAudit('delete_b2b_rate', 'hotel_rate', `Deleted B2B rate ${summary}`, id);
}

export async function fetchEnquiries(): Promise<Enquiry[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('enquiries')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(250);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapEnquiry(r as Record<string, unknown>));
}

export async function updateEnquiry(id: string, patch: Partial<Enquiry>): Promise<void> {
  const client = requireSupabase();
  const mapped: Record<string, unknown> = {};
  if (patch.status !== undefined) mapped.status = patch.status;
  if (patch.assignedStaffId !== undefined) mapped.assigned_staff_id = patch.assignedStaffId || null;
  if (patch.assignedStaffName !== undefined) mapped.assigned_staff_name = patch.assignedStaffName || null;
  if (patch.followUpDate !== undefined) mapped.follow_up_date = patch.followUpDate || null;
  if (patch.remarks !== undefined) mapped.remarks = patch.remarks;
  if (patch.convertedBookingId !== undefined) mapped.converted_booking_id = patch.convertedBookingId;
  const { error } = await client.from('enquiries').update(mapped).eq('id', id);
  if (error) throw new Error(error.message);
  await logAudit('update_enquiry', 'enquiry', `Updated enquiry ${id}`, id);
}

export async function deleteEnquiry(id: string, refNum: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('enquiries').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logAudit('delete_enquiry', 'enquiry', `Deleted enquiry ${refNum}`, id);
}

export async function fetchQuotations(): Promise<Quotation[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('quotations')
    .select('*, quotation_items(*)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    quotationRef: String(r.quotation_ref),
    version: Number(r.version ?? 1),
    enquiryId: (r.enquiry_id as string) || undefined,
    customerName: String(r.customer_name),
    customerEmail: (r.customer_email as string) || undefined,
    customerPhone: (r.customer_phone as string) || undefined,
    hotelId: (r.hotel_id as string) || undefined,
    hotelName: String(r.hotel_name),
    checkIn: String(r.check_in),
    checkOut: String(r.check_out),
    nights: Number(r.nights ?? 1),
    adults: Number(r.adults ?? 2),
    children: Number(r.children ?? 0),
    rooms: Number(r.rooms ?? 1),
    mealPlan: (r.meal_plan as string) || undefined,
    subtotal: Number(r.subtotal ?? 0),
    taxAmount: Number(r.tax_amount ?? 0),
    discountAmount: Number(r.discount_amount ?? 0),
    totalAmount: Number(r.total_amount ?? 0),
    currency: String(r.currency || 'INR'),
    validUntil: (r.valid_until as string) || undefined,
    paymentTerms: (r.payment_terms as string) || undefined,
    cancellationPolicy: (r.cancellation_policy as string) || undefined,
    inclusions: (r.inclusions as string) || undefined,
    exclusions: (r.exclusions as string) || undefined,
    status: String(r.status) as Quotation['status'],
    items: Array.isArray(r.quotation_items)
      ? r.quotation_items.map((it: Record<string, unknown>) => ({
          id: String(it.id),
          description: String(it.description),
          quantity: Number(it.quantity ?? 1),
          unitPrice: Number(it.unit_price ?? 0),
          taxPercent: Number(it.tax_percent ?? 0),
          lineTotal: Number(it.line_total ?? 0),
        }))
      : [],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export async function createQuotation(
  q: Omit<Quotation, 'id' | 'quotationRef' | 'createdAt' | 'updatedAt'>,
): Promise<Quotation> {
  const client = requireSupabase();
  const year = new Date().getFullYear();
  const suffix = crypto.randomUUID().slice(0, 6).toUpperCase();
  const quotationRef = `C4Q-${year}-${suffix}`;
  const { data, error } = await client
    .from('quotations')
    .insert({
      quotation_ref: quotationRef,
      version: q.version || 1,
      enquiry_id: q.enquiryId || null,
      customer_name: q.customerName,
      customer_email: q.customerEmail || null,
      customer_phone: q.customerPhone || null,
      hotel_id: q.hotelId && /^[0-9a-f-]{36}$/i.test(q.hotelId) ? q.hotelId : null,
      hotel_name: q.hotelName,
      check_in: q.checkIn,
      check_out: q.checkOut,
      nights: q.nights,
      adults: q.adults,
      children: q.children,
      rooms: q.rooms,
      meal_plan: q.mealPlan || 'CP',
      subtotal: q.subtotal,
      tax_amount: q.taxAmount,
      discount_amount: q.discountAmount,
      total_amount: q.totalAmount,
      currency: q.currency || 'INR',
      valid_until: q.validUntil || null,
      payment_terms: q.paymentTerms || null,
      cancellation_policy: q.cancellationPolicy || null,
      inclusions: q.inclusions || null,
      exclusions: q.exclusions || null,
      status: q.status || 'Draft',
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Unable to create quotation.');

  if (q.items && q.items.length > 0) {
    await client.from('quotation_items').insert(
      q.items.map((it) => ({
        quotation_id: data.id,
        description: it.description,
        quantity: it.quantity,
        unit_price: it.unitPrice,
        tax_percent: it.taxPercent,
        line_total: it.lineTotal,
      })),
    );
  }
  await logAudit('create_quotation', 'quotation', `Created quotation ${quotationRef}`, String(data.id));
  return { ...q, id: String(data.id), quotationRef };
}

export async function fetchBookings(): Promise<Booking[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(250);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapBooking(r as Record<string, unknown>));
}

export async function createBooking(
  payload: Omit<Booking, 'id' | 'bookingRef' | 'balanceAmount' | 'paymentStatus' | 'createdAt' | 'updatedAt'>,
  _existingBookings?: Booking[],
): Promise<{ id: string; bookingRef: string; balanceAmount: number; paymentStatus: Booking['paymentStatus'] }> {
  const client = requireSupabase();
  if (!payload.hotelId || !/^[0-9a-f-]{36}$/i.test(payload.hotelId)) {
    throw new Error('Select a valid hotel saved in Supabase before confirming a booking.');
  }
  if (!payload.roomId || !/^[0-9a-f-]{36}$/i.test(payload.roomId)) {
    throw new Error('Select a valid room category so live inventory can be locked atomically.');
  }

  const { data, error } = await client.rpc('confirm_booking_atomic', {
    p_hotel_id: payload.hotelId,
    p_room_id: payload.roomId,
    p_check_in: payload.checkIn,
    p_check_out: payload.checkOut,
    p_rooms: payload.rooms,
    p_customer_name: payload.customerName.trim(),
    p_customer_phone: payload.customerPhone.trim(),
    p_customer_email: payload.customerEmail?.trim() || '',
    p_total_amount: payload.totalAmount,
    p_advance_received: payload.advanceReceived || 0,
    p_meal_plan: payload.mealPlan || 'CP',
    p_adults: payload.adults,
    p_children: payload.children,
    p_enquiry_id: payload.enquiryId && /^[0-9a-f-]{36}$/i.test(payload.enquiryId) ? payload.enquiryId : null,
    p_remarks: payload.remarks || null,
    p_b2b_tariff: payload.b2bTariff ?? null,
    p_payment_mode: 'Bank Transfer',
    p_transaction_ref: 'Initial Advance',
    p_booking_status: payload.bookingStatus || 'Confirmed',
    p_travel_agent_id: null,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Unable to confirm booking atomically.');
  }

  const res = data as {
    id: string;
    booking_ref: string;
    balance_amount?: number;
    payment_status?: Booking['paymentStatus'];
  };
  await logAudit('create_booking', 'booking', `Confirmed booking ${res.booking_ref}`, res.id);
  return {
    id: res.id,
    bookingRef: res.booking_ref,
    balanceAmount: Number(res.balance_amount ?? Math.max(0, payload.totalAmount - (payload.advanceReceived || 0))),
    paymentStatus: res.payment_status ?? 'Unpaid',
  };
}

export async function updateBooking(id: string, patch: Partial<Booking>, note?: string): Promise<void> {
  const client = requireSupabase();
  if (patch.bookingStatus !== undefined) {
    const { error: statusError } = await client.rpc('update_booking_status_atomic', {
      p_booking_id: id,
      p_new_status: patch.bookingStatus,
      p_note: note || null,
    });
    if (statusError) throw new Error(statusError.message);
  }

  const mapped: Record<string, unknown> = {};
  if (patch.totalAmount !== undefined) mapped.total_amount = patch.totalAmount;
  if (patch.remarks !== undefined) mapped.remarks = patch.remarks;
  if (Object.keys(mapped).length > 0) {
    const { error } = await client.from('bookings').update(mapped).eq('id', id);
    if (error) throw new Error(error.message);
  }
  await logAudit(
    'update_booking',
    'booking',
    `Updated booking ${id}${patch.bookingStatus ? ` -> ${patch.bookingStatus}` : ''}`,
    id,
  );
}

export async function deleteBooking(id: string, bookingRef: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('bookings').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logAudit('delete_booking', 'booking', `Deleted booking ${bookingRef}`, id);
}

export async function fetchPayments(): Promise<Payment[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => mapPayment(r as Record<string, unknown>));
}

export async function recordPayment(
  payment: Omit<Payment, 'id' | 'createdAt' | 'recordedBy'>,
  booking: Booking,
  _existingPaymentsForBooking?: Payment[],
): Promise<{
  paymentId: string;
  netReceived: number;
  balanceAmount: number;
  paymentStatus: Booking['paymentStatus'];
}> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('record_payment_atomic', {
    p_booking_id: booking.id,
    p_payment_type: payment.paymentType,
    p_amount: Number(payment.amount),
    p_payment_date: payment.paymentDate,
    p_payment_mode: payment.paymentMode,
    p_transaction_ref: payment.transactionRef || null,
    p_remarks: payment.remarks || null,
  });

  if (error || !data) throw new Error(error?.message || 'Unable to record payment atomically.');

  const res = data as {
    payment_id: string;
    net_received: number;
    balance_amount: number;
    payment_status: Booking['paymentStatus'];
  };

  await logAudit(
    'record_payment',
    'payment',
    `Recorded ${payment.paymentType} of ${payment.amount} for ${booking.bookingRef}`,
    res.payment_id,
  );
  return {
    paymentId: res.payment_id,
    netReceived: Number(res.net_received ?? 0),
    balanceAmount: Number(res.balance_amount ?? 0),
    paymentStatus: res.payment_status ?? booking.paymentStatus,
  };
}

export async function fetchCustomers(): Promise<Customer[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('customers').select('*').limit(300);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    phone: String(r.phone),
    whatsapp: (r.whatsapp as string) || undefined,
    email: String(r.email),
    address: (r.address as string) || undefined,
    country: (r.country as string) || 'India',
    source: (r.source as string) || 'Website',
    remarks: (r.remarks as string) || undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export async function saveCustomer(
  cust: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const client = requireSupabase();
  const payload = {
    name: cust.name.trim(),
    phone: cust.phone.trim(),
    whatsapp: cust.whatsapp?.trim() || null,
    email: cust.email.trim(),
    address: cust.address?.trim() || null,
    country: cust.country?.trim() || 'India',
    source: cust.source?.trim() || 'Website',
    remarks: cust.remarks?.trim() || null,
  };
  if (cust.id) {
    const { error } = await client.from('customers').update(payload).eq('id', cust.id);
    if (error) throw new Error(error.message);
    return cust.id;
  }
  const { data, error } = await client.from('customers').insert(payload).select('id').single();
  if (error || !data) throw new Error(error?.message || 'Unable to save customer.');
  return String(data.id);
}

export async function fetchNotes(
  parentCol: 'enquiries' | 'bookings',
  parentId: string,
): Promise<InternalNote[]> {
  const client = requireSupabase();
  if (parentCol !== 'enquiries') return [];
  const { data, error } = await client
    .from('enquiry_notes')
    .select('*')
    .eq('enquiry_id', parentId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    authorUid: String(r.author_id || ''),
    authorName: String(r.author_name),
    content: String(r.content),
    createdAt: r.created_at,
  }));
}

export async function addInternalNote(
  parentCol: 'enquiries' | 'bookings',
  parentId: string,
  content: string,
): Promise<void> {
  const client = requireSupabase();
  const { data: { user } } = await client.auth.getUser();
  if (!user || parentCol !== 'enquiries') return;
  const { error } = await client.from('enquiry_notes').insert({
    enquiry_id: parentId,
    author_id: user.id,
    author_name: user.email || 'Staff',
    content: content.trim().slice(0, 2000),
  });
  if (error) throw new Error(error.message);
}

export async function fetchProfiles(): Promise<StaffProfile[]> {
  const client = requireSupabase();
  const { data, error } = await client.from('profiles').select('*').limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    uid: String(r.id),
    email: String(r.email),
    displayName: String(r.display_name),
    phone: (r.phone as string) || undefined,
    role: String(r.role_code) as StaffRole,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export async function saveProfile(
  profile: Omit<StaffProfile, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('profiles').upsert({
    id: profile.uid,
    email: profile.email.trim(),
    display_name: profile.displayName.trim(),
    phone: profile.phone?.trim() || null,
    role_code: profile.role === 'staff' ? 'reservation_executive' : profile.role,
    is_active: profile.isActive,
  });
  if (error) throw new Error(error.message);
  await logAudit('save_staff_profile', 'profile', `Saved ${profile.role} profile for ${profile.email}`, profile.uid);
}

export async function fetchTravelAgents(): Promise<TravelAgent[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('travel_agents')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    profileId: (r.profile_id as string) || undefined,
    agencyName: String(r.agency_name),
    contactPerson: String(r.contact_person),
    phone: String(r.phone),
    email: String(r.email),
    city: (r.city as string) || undefined,
    gstNumber: (r.gst_number as string) || undefined,
    website: (r.website as string) || undefined,
    approvalStatus: String(r.approval_status) as TravelAgent['approvalStatus'],
    markupPercent: Number(r.markup_percent ?? 10),
    notes: (r.notes as string) || undefined,
    createdAt: r.created_at,
  }));
}

export async function updateTravelAgentStatus(
  id: string,
  approvalStatus: TravelAgent['approvalStatus'],
  markupPercent?: number,
): Promise<void> {
  const client = requireSupabase();
  const patch: Record<string, unknown> = { approval_status: approvalStatus };
  if (markupPercent !== undefined) patch.markup_percent = markupPercent;
  if (approvalStatus === 'approved') patch.approved_at = new Date().toISOString();
  const { error } = await client.from('travel_agents').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
  await logAudit('update_travel_agent', 'travel_agent', `Set agent status to ${approvalStatus}`, id);
}

export async function fetchHotelSettlements(): Promise<HotelSettlement[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('hotel_settlements')
    .select('*, hotels(name)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    hotelId: String(r.hotel_id),
    hotelName: (r.hotels as { name?: string } | null)?.name ?? '',
    settlementRef: String(r.settlement_ref),
    periodStart: String(r.period_start),
    periodEnd: String(r.period_end),
    grossBookingValue: Number(r.gross_booking_value ?? 0),
    commissionAmount: Number(r.commission_amount ?? 0),
    refundsDeducted: Number(r.refunds_deducted ?? 0),
    additionalCharges: Number(r.additional_charges ?? 0),
    netHotelPayable: Number(r.net_hotel_payable ?? 0),
    amountPaid: Number(r.amount_paid ?? 0),
    outstandingAmount: Number(r.outstanding_amount ?? 0),
    status: String(r.status) as HotelSettlement['status'],
    notes: (r.notes as string) || undefined,
    createdAt: r.created_at,
  }));
}

export async function saveHotelSettlement(
  s: Omit<HotelSettlement, 'id' | 'settlementRef' | 'createdAt'>,
): Promise<HotelSettlement> {
  const client = requireSupabase();
  const ref = `C4S-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const { data, error } = await client
    .from('hotel_settlements')
    .insert({
      hotel_id: s.hotelId,
      settlement_ref: ref,
      period_start: s.periodStart,
      period_end: s.periodEnd,
      gross_booking_value: s.grossBookingValue,
      commission_amount: s.commissionAmount,
      refunds_deducted: s.refundsDeducted,
      additional_charges: s.additionalCharges,
      net_hotel_payable: s.netHotelPayable,
      amount_paid: s.amountPaid,
      outstanding_amount: s.outstandingAmount,
      status: s.status,
      notes: s.notes || null,
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Unable to save settlement.');
  await logAudit('create_settlement', 'hotel_settlement', `Recorded settlement ${ref}`, String(data.id));
  return { ...s, id: String(data.id), settlementRef: ref };
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    category: String(r.category) as AppNotification['category'],
    title: String(r.title),
    message: String(r.message),
    entityType: (r.entity_type as string) || undefined,
    entityId: (r.entity_id as string) || undefined,
    isRead: Boolean(r.is_read),
    createdAt: r.created_at,
  }));
}

export async function markNotificationRead(id: string): Promise<void> {
  const client = requireSupabase();
  await client.from('notifications').update({ is_read: true }).eq('id', id);
}

export async function fetchPartnerEnquiries(): Promise<PartnerEnquiry[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('hotel_partners')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    propertyName: String(r.hotel_name),
    location: String(r.location),
    ownerName: String(r.contact_person),
    designation: (r.designation as string) || undefined,
    phone: String(r.phone),
    email: String(r.email),
    roomCount: r.room_count !== null ? Number(r.room_count) : undefined,
    currentChannels: (r.current_channels as string) || undefined,
    servicesRequired: (r.services_required as string) || undefined,
    message: (r.message as string) || undefined,
    status: String(r.status) as PartnerEnquiry['status'],
    createdAt: r.created_at,
  }));
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: (r.phone as string) || undefined,
    subject: String(r.subject),
    message: String(r.message),
    status: String(r.status) as ContactMessage['status'],
    createdAt: r.created_at,
  }));
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('activity_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    id: String(r.id),
    actorUid: String(r.actor_id || ''),
    actorEmail: String(r.actor_email),
    action: String(r.action),
    entityType: String(r.entity_type),
    entityId: (r.entity_id as string) || undefined,
    summary: String(r.summary),
    createdAt: r.created_at,
  }));
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('company_settings').upsert({
    id: 'default',
    company_name: settings.companyName,
    tagline: settings.tagline,
    supporting_line: settings.supportingLine,
    phone: settings.phone,
    whatsapp_number: settings.whatsappNumber,
    email: settings.email,
    office_address: settings.officeAddress,
    business_hours: settings.businessHours,
    instagram_url: settings.instagramUrl,
    facebook_url: settings.facebookUrl,
    linkedin_url: settings.linkedinUrl,
    notification_email: settings.notificationEmail,
    booking_policy_summary: settings.bookingPolicySummary,
    cancellation_policy_summary: settings.cancellationPolicySummary ?? '',
    payment_terms_summary: settings.paymentTermsSummary ?? '',
    default_commission_percent: settings.defaultCommissionPercent ?? 15,
  });
  if (error) throw new Error(error.message);
  await logAudit('update_settings', 'company_settings', 'Updated company details and policies', 'default');
}

export async function saveSitePageContent(content: SitePageContent): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('website_content').upsert({
    id: 'pages',
    hero_headline: content.heroHeadline,
    hero_subheadline: content.heroSubheadline,
    about_intro: content.aboutIntro,
    vision_text: content.visionText,
    mission_text: content.missionText,
    philosophy_text: content.philosophyText,
    services_intro: content.servicesIntro,
    privacy_policy_text: content.privacyPolicyText,
    terms_text: content.termsText,
    cancellation_policy_text: content.cancellationPolicyText ?? '',
    cookie_policy_text: content.cookiePolicyText ?? '',
    status: 'published',
  });
  if (error) throw new Error(error.message);
  await logAudit('update_content', 'website_content', 'Published website page content', 'pages');
}

export function formatTimestamp(value: unknown): string {
  if (!value) return '—';
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return '—';
}

export { isSupabaseConfigured };
