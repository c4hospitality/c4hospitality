export type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Quotation Sent'
  | 'Follow-up Required'
  | 'Converted'
  | 'Lost';

export type BookingStatus =
  | 'Tentative'
  | 'Confirmed'
  | 'Cancelled'
  | 'Checked In'
  | 'Checked Out';

export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Refunded';

export type PaymentType = 'Advance' | 'Second Payment' | 'Final Payment' | 'Refund';

export type PaymentMode = 'Bank Transfer' | 'UPI' | 'Cash' | 'Cheque' | 'Card' | 'Other';

export type StaffRole = 'admin' | 'staff';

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
  blockedRooms: number;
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
  validFrom: string;
  validUntil: string;
  weekdayRate: number;
  weekendRate: number;
  mealPlan: string;
  extraBedRate?: number;
  childWithBedRate?: number;
  childWithoutBedRate?: number;
  taxPercent: number;
  currency: string;
  specialConditions?: string;
  remarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  whatsapp?: string;
  email: string;
  address?: string;
  remarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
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
  status: EnquiryStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  followUpDate?: string;
  remarks?: string;
  convertedBookingId?: string;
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
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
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
  phone: string;
  email: string;
  roomCount?: number;
  message?: string;
  status: 'New' | 'Reviewed' | 'Contacted' | 'Closed';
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
  updatedAt?: unknown;
}
