export type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Availability Checking'
  | 'Quotation Prepared'
  | 'Quotation Sent'
  | 'Follow-up Required'
  | 'Converted'
  | 'Lost'
  | 'Cancelled';

export type BookingStatus =
  | 'Tentative'
  | 'Awaiting Advance'
  | 'Confirmed'
  | 'Partially Paid'
  | 'Fully Paid'
  | 'Checked In'
  | 'Checked Out'
  | 'Cancelled'
  | 'No Show';

export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Refunded';

export type PaymentType =
  | 'Advance'
  | 'Second Payment'
  | 'Final Payment'
  | 'Balance Payment'
  | 'Full Payment'
  | 'Refund';

export type PaymentMode =
  | 'Bank Transfer'
  | 'UPI'
  | 'Cash'
  | 'Cheque'
  | 'Card'
  | 'Payment Gateway'
  | 'Other';

export type StaffRole =
  | 'super_admin'
  | 'admin'
  | 'reservation_manager'
  | 'reservation_executive'
  | 'sales_manager'
  | 'accounts_manager'
  | 'marketing_executive'
  | 'hotel_partner'
  | 'travel_agent'
  | 'staff';

export type MealPlan = 'EP' | 'CP' | 'MAP' | 'AP' | 'To Be Confirmed';

export interface StaffProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: StaffRole;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Hotel {
  id: string;
  slug: string;
  name: string;
  location: string;
  city: string;
  region: string;
  country: string;
  shortDescription?: string;
  description?: string;
  coverImage?: string;
  gallery?: string[];
  amenities?: string[];
  mealPlans?: string[];
  checkInTime?: string;
  checkOutTime?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  mapQuery?: string;
  mapEmbedUrl?: string;
  commissionPercent?: number;
  isActive: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoomCategory {
  id: string;
  hotelId: string;
  name: string;
  description?: string;
  totalInventory: number;
  maxOccupancy: number;
  adultCapacity: number;
  childCapacity: number;
  extraBedAvailable: boolean;
  images?: string[];
  amenities?: string[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoomInventory {
  id: string;
  hotelId: string;
  hotelName?: string;
  roomCategoryId: string;
  roomCategoryName?: string;
  date: string;
  totalRooms: number;
  confirmedRooms?: number;
  blockedRooms: number;
  maintenanceRooms?: number;
  remarks?: string;
  updatedAt?: unknown;
}

export interface HotelRate {
  id: string;
  hotelId: string;
  hotelName?: string;
  roomCategoryId?: string;
  roomCategoryName: string;
  season: string;
  rateType?: string;
  validFrom: string;
  validUntil: string;
  singleRate?: number;
  weekdayRate: number;
  weekendRate: number;
  tripleRate?: number;
  mealPlan: string;
  extraBedRate?: number;
  adultSupplement?: number;
  peakSupplement?: number;
  galaDinnerSupplement?: number;
  childWithBedRate?: number;
  childWithoutBedRate?: number;
  agentMarkupPercent?: number;
  taxPercent: number;
  currency: string;
  blackoutDates?: string[];
  specialConditions?: string;
  remarks?: string;
  approvalStatus?: 'draft' | 'pending' | 'approved' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgentAuthorizedRate {
  id: string;
  hotelId: string;
  hotelName: string;
  roomId?: string;
  roomCategoryName: string;
  season: string;
  mealPlan: string;
  validFrom: string;
  validUntil: string;
  agentWeekdayRate: number;
  agentWeekendRate: number;
  agentExtraBedRate?: number;
  taxPercent: number;
  currency: string;
  specialConditions?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  whatsapp?: string;
  email: string;
  address?: string;
  country?: string;
  source?: string;
  remarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TravelAgent {
  id: string;
  profileId?: string;
  agencyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  city?: string;
  gstNumber?: string;
  website?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'suspended';
  markupPercent: number;
  notes?: string;
  createdAt?: unknown;
}

export interface Enquiry {
  id: string;
  referenceNumber: string;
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
  source?: string;
  status: EnquiryStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  followUpDate?: string;
  remarks?: string;
  convertedBookingId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuotationItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number;
  lineTotal: number;
}

export interface Quotation {
  id: string;
  quotationRef: string;
  version: number;
  enquiryId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  hotelId?: string;
  hotelName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  rooms: number;
  mealPlan?: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  validUntil?: string;
  paymentTerms?: string;
  cancellationPolicy?: string;
  inclusions?: string;
  exclusions?: string;
  status: 'Draft' | 'Sent' | 'Revised' | 'Accepted' | 'Expired' | 'Rejected';
  items?: QuotationItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Booking {
  id: string;
  bookingRef: string;
  enquiryId?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerWhatsapp?: string;
  customerEmail?: string;
  hotelId: string;
  hotelName: string;
  hotelLocation?: string;
  roomId?: string;
  checkIn: string;
  checkOut: string;
  roomCategory?: string;
  rooms: number;
  adults: number;
  children: number;
  mealPlan?: string;
  b2bTariff?: number;
  totalAmount: number;
  advanceReceived: number;
  balanceAmount: number;
  commissionPercent?: number;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  inclusions?: string;
  exclusions?: string;
  remarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Payment {
  id: string;
  bookingId: string;
  bookingRef: string;
  customerName?: string;
  hotelName?: string;
  paymentType: PaymentType;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  transactionRef?: string;
  remarks?: string;
  recordedBy?: string;
  createdAt?: unknown;
}

export interface HotelSettlement {
  id: string;
  hotelId: string;
  hotelName?: string;
  settlementRef: string;
  periodStart: string;
  periodEnd: string;
  grossBookingValue: number;
  commissionAmount: number;
  refundsDeducted: number;
  additionalCharges: number;
  netHotelPayable: number;
  amountPaid: number;
  outstandingAmount: number;
  status: 'Pending' | 'Partially Paid' | 'Settled';
  notes?: string;
  createdAt?: unknown;
}

export interface InternalNote {
  id: string;
  authorUid: string;
  authorName: string;
  content: string;
  createdAt?: unknown;
}

export interface PartnerEnquiry {
  id: string;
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
  status: 'New' | 'Reviewed' | 'Contacted' | 'Proposal Sent' | 'Onboarded' | 'Closed';
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied' | 'Closed';
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  category: 'enquiry' | 'booking' | 'payment' | 'arrival' | 'follow_up' | 'cancellation' | 'partner' | 'system';
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface Testimonial {
  id: string;
  authorName: string;
  authorRole: string;
  organization: string;
  quote: string;
  isApproved: boolean;
  displayOrder: number;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  createdAt?: unknown;
}

export interface SiteSettings {
  companyName: string;
  tagline: string;
  supportingLine: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  officeAddress: string;
  businessHours: string;
  instagramUrl: string;
  facebookUrl: string;
  linkedinUrl: string;
  notificationEmail: string;
  bookingPolicySummary: string;
  cancellationPolicySummary?: string;
  paymentTermsSummary?: string;
  defaultCommissionPercent?: number;
  updatedAt?: unknown;
}

export interface SitePageContent {
  heroHeadline: string;
  heroSubheadline: string;
  aboutIntro: string;
  visionText: string;
  missionText: string;
  philosophyText: string;
  servicesIntro: string;
  privacyPolicyText: string;
  termsText: string;
  cancellationPolicyText?: string;
  cookiePolicyText?: string;
  updatedAt?: unknown;
}
