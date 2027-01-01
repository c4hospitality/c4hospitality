import type { Hotel, SitePageContent, SiteSettings } from '../types/hospitality';

export const BRAND_IMAGES = {
  logo: '/assets/aistudio/WhatsApp_Image_2026-12-20_at_4.34.25_PM__1__f84ecb49.jpeg',
  hero: '/src/assets/images/hero_himalayan_resort_1798713729131.jpg',
  greenos: '/assets/hotels/greenos/exterior-twilight.jpg',
  kisa: '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.20_86796e30.jpeg',
  lha: '/src/assets/images/hotel_lha_darjeeling_1798713729503.jpg',
  suite: '/src/assets/images/suite_interior_luxury_1798713729164.jpg',
  dining: '/src/assets/images/dining_hospitality_lounge_1798713731761.jpg',
} as const;

export const INITIAL_HOTELS: Hotel[] = [
  {
    id: 'greenos-hotel',
    slug: 'greenos-hotel',
    name: "Hotel Greeno's",
    location: 'NH31A, Near STCS Office, Deorali Bazar, Gangtok, Sikkim 737102, India',
    city: 'Gangtok',
    region: 'Sikkim',
    country: 'India',
    shortDescription:
      'Boutique hotel located at Deorali Bazar on NH31A in Gangtok, ~0.8 km from Do-Drul Chorten and ~1.5 km from MG Marg Market.',
    description:
      "Hotel Greeno's (A Unit of Serene Blossom) is located on NH31A near the STCS Office in Deorali Bazar, Gangtok, Sikkim (737102). Conveniently positioned approximately 0.8 km from Do-Drul Chorten and 1.5 km from MG Marg Market, the property features Super Deluxe, Executive, Executive Premium, and Family rooms along with an on-site restaurant, complimentary Wi-Fi, parking, 24-hour front desk support, and power backup. Minimum check-in age is 18 years.",
    coverImage: '/assets/hotels/greenos/exterior-twilight.jpg',
    gallery: [
      '/assets/hotels/greenos/exterior-twilight.jpg',
      '/assets/hotels/greenos/exterior-day.jpg',
      '/assets/hotels/greenos/exterior-facade-sign.jpg',
      '/assets/hotels/greenos/lobby-reception.jpg',
      '/assets/hotels/greenos/lobby-lounge.jpg',
      '/assets/hotels/greenos/entrance-grand.jpg',
      '/assets/hotels/greenos/restaurant-dining.jpg',
      '/assets/hotels/greenos/elevator-staircase.jpg',
      '/assets/hotels/greenos/room-exec-premium-balcony-1.jpg',
      '/assets/hotels/greenos/room-executive-hillview.jpg',
      '/assets/hotels/greenos/room-super-deluxe.jpg',
    ],
    amenities: [
      'Free High-Speed Wi-Fi',
      'On-site Restaurant',
      'In-Room Dining',
      'Parking',
      '24-Hour Front Desk',
      'CCTV Security',
      'Room Service',
      'Housekeeping',
      'Power Backup',
    ],
    mealPlans: ['EP', 'CP', 'MAP', 'AP'],
    checkInTime: '1:00 PM – 2:00 PM',
    checkOutTime: '10:30 AM – 11:00 AM',
    contactName: '',
    contactPhone: '+91 97491 73117',
    contactEmail: '',
    mapQuery: 'Hotel Greenos, NH31A, Near STCS Office, Deorali Bazar, Gangtok, Sikkim 737102',
    mapEmbedUrl: '',
    commissionPercent: 15,
    isActive: true,
    displayOrder: 1,
  },
  {
    id: 'kisa-residency',
    slug: 'kisa-residency',
    name: 'Kisa Residency',
    location: 'Lachen, North Sikkim, India',
    city: 'Lachen',
    region: 'North Sikkim',
    country: 'India',
    shortDescription:
      'Represented by C4 Hospitality in Lachen, North Sikkim. Official room categories, facilities, and seasonal details are maintained through the admin dashboard.',
    description:
      'Kisa Residency is part of the C4 Hospitality portfolio in Lachen, North Sikkim. All property descriptions, room configurations, seasonal operating notes, amenities, and meal plans are configured directly inside the C4 Hospitality admin portal.',
    coverImage: '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.20_86796e30.jpeg',
    gallery: [
      '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.20_86796e30.jpeg',
      '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.23_df19ccb2.jpeg',
      '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.21_a8d5ee9d.jpeg',
      '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.23__1__4c29ee35.jpeg',
    ],
    amenities: [],
    mealPlans: ['EP', 'CP', 'MAP', 'AP'],
    checkInTime: 'To be confirmed by reservation desk',
    checkOutTime: 'To be confirmed by reservation desk',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    mapQuery: 'Lachen, North Sikkim, India',
    mapEmbedUrl: '',
    commissionPercent: 15,
    isActive: true,
    displayOrder: 2,
  },
  {
    id: 'lha-hotel',
    slug: 'lha-hotel',
    name: 'Lha Hotel',
    location: '20/1/A, Gandhi Road, Opp. Himalayan Nursery School, Limbugaon, Darjeeling, West Bengal 734101, India',
    city: 'Darjeeling',
    region: 'West Bengal',
    country: 'India',
    shortDescription:
      'Hillside property in Darjeeling located ~100 m from Mall Road / Chowrasta with Kanchenjunga and valley view rooms.',
    description:
      'Lha Hotel (LHA Hotels – Sammbhawa) is situated on Gandhi Road in Limbugaon, Darjeeling, West Bengal (734101), approximately 100 metres from Mall Road and Chowrasta. The property features Premium Kanchenjunga View, Premium Valley / Town View, Deluxe Non-View, and Family rooms, complemented by a sun terrace with panoramic Himalayan views, on-site restaurant, elevator, free Wi-Fi, tour desk, and on-site parking.',
    coverImage: BRAND_IMAGES.lha,
    gallery: [BRAND_IMAGES.lha, BRAND_IMAGES.suite, BRAND_IMAGES.dining],
    amenities: [
      'Sun Terrace',
      'Panoramic Kanchenjunga Views',
      'On-site Restaurant',
      'In-Room Dining',
      'Free Wi-Fi',
      '24-Hour Front Desk',
      'Elevator',
      'Concierge & Tour Desk',
      'On-site Parking',
      'Indoor Games & Lounge',
      'CCTV Security',
    ],
    mealPlans: ['EP', 'CP', 'MAP', 'AP'],
    checkInTime: '2:00 PM',
    checkOutTime: '11:00 AM',
    contactName: '',
    contactPhone: '+91 90461 37849',
    contactEmail: 'reservations@lhahotels.com',
    mapQuery: 'LHA Hotels Sammbhawa, 20/1/A Gandhi Road, Limbugaon, Darjeeling, West Bengal 734101',
    mapEmbedUrl: '',
    commissionPercent: 15,
    isActive: true,
    displayOrder: 3,
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  companyName: 'C4 Hospitality',
  tagline: 'Elevating Hospitality. Maximising Hotel Performance.',
  supportingLine: 'Strategic Hotel Sales, Marketing & Reservation Management',
  phone: '[Official business phone to be updated]',
  whatsappNumber: '[Official WhatsApp number to be updated]',
  email: 'c4reservation@gmail.com',
  officeAddress: '[Registered office address to be updated]',
  businessHours: 'Monday to Saturday · Standard Reservation Desk Hours',
  instagramUrl: '',
  facebookUrl: '',
  linkedinUrl: '',
  notificationEmail: 'c4reservation@gmail.com',
  bookingPolicySummary:
    'All enquiries submitted through this website are reservation requests, not automatic confirmations. Availability, final tariff, meal plans, and cancellation terms are confirmed directly by the C4 Hospitality reservation team before any booking is finalized.',
  cancellationPolicySummary:
    'Cancellation and amendment slabs vary by property, room category, and travel season. Verified terms are issued in writing on every quotation and booking confirmation voucher.',
  paymentTermsSummary:
    'An advance deposit confirms room inventory allocation. Balance payment schedules are specified on the official quotation and booking voucher.',
  defaultCommissionPercent: 15,
};

export const DEFAULT_PAGE_CONTENT: SitePageContent = {
  heroHeadline: 'Transforming Hotel Potential into Exceptional Performance.',
  heroSubheadline:
    'C4 Hospitality delivers strategic hotel sales, marketing, reservation and distribution solutions designed to maximise hotel performance and create sustainable business growth.',
  aboutIntro:
    'C4 Hospitality is a dedicated hotel sales, marketing, representation, and reservation management company serving independent hotels and resorts across Sikkim, Darjeeling, and Northeast India. We act as the commercial extension of every partner property—bridging refined hospitality with disciplined distribution, guest communication, and reservation tracking.',
  visionText:
    'To be the most trusted hotel representation and commercial management partner in the Eastern Himalayas and Northeast India, recognized for integrity, regional expertise, and lasting guest relationships.',
  missionText:
    'To support partner hotels with structured sales outreach, brand positioning, confidential B2B contracting, and attentive reservation management that converts every genuine enquiry into a memorable stay.',
  philosophyText:
    'Every hotel holds a distinct sense of place. Rather than applying generic booking templates, we represent each property thoughtfully—respecting its local context, seasonal rhythms, and owner goals while giving guests clear, transparent reservation guidance.',
  servicesIntro:
    'Structured commercial, distribution, and reservation representation tailored to boutique hotels, mountain lodges, and independent properties across Sikkim, Darjeeling, and Northeast India.',
  privacyPolicyText:
    'C4 Hospitality collects guest enquiry information—such as name, phone number, WhatsApp number, email address, stay dates, and room preferences—solely to respond to reservation requests, share availability quotations, and manage confirmed stays. Confidential hotel B2B rates and supplier contracts are restricted exclusively to authorized C4 Hospitality personnel. Contact details and data removal requests may be sent to our official email address once updated in Settings.',
  termsText:
    'Submitting a reservation enquiry on this website does not constitute a confirmed booking or binding contract. All reservations remain tentative until availability is verified, applicable terms and payment schedules are shared by the C4 Hospitality reservation team, and an official booking reference voucher is issued. Cancellation, amendment, and seasonal tariff policies vary by property and will be provided in writing prior to confirmation.',
  cancellationPolicyText:
    'Cancellation, date-amendment, and no-show policies depend on the specific property, room category, and travel season. Peak-season and blackout-date bookings may carry stricter non-refundable conditions stated clearly on your quotation.',
  cookiePolicyText:
    'This website uses essential browser storage solely for authentication sessions, navigation state, and optional analytics when enabled by the administrator. Confidential rates and payment data are never stored in browser cookies.',
};

export const ENQUIRY_CONFIRMATION_MESSAGE =
  'Thank you for contacting C4 Hospitality. Your reservation enquiry has been received. Our reservation team will contact you shortly to confirm availability and provide the best possible offer.';
