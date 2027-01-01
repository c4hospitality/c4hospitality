import type { Hotel, SitePageContent, SiteSettings } from '../types/hospitality';

export const BRAND_IMAGES = {
  logo: '/assets/aistudio/WhatsApp_Image_2026-12-20_at_4.34.25_PM__1__f84ecb49.jpeg',
  hero: '/src/assets/images/hero_himalayan_resort_1798713729131.jpg',
  greenos: '/src/assets/images/hotel_greenos_gangtok_1798713727015.jpg',
  kisa: '/src/assets/images/hotel_kisa_lachen_1798713727737.jpg',
  lha: '/src/assets/images/hotel_lha_darjeeling_1798713729503.jpg',
  suite: '/src/assets/images/suite_interior_luxury_1798713729164.jpg',
  dining: '/src/assets/images/dining_hospitality_lounge_1798713731761.jpg',
} as const;

export const INITIAL_HOTELS: Hotel[] = [
  {
    id: 'greenos-hotel',
    slug: 'greenos-hotel',
    name: 'Greenos Hotel',
    location: 'Gangtok, Sikkim, India',
    city: 'Gangtok',
    region: 'Sikkim',
    country: 'India',
    shortDescription:
      'Represented by C4 Hospitality in Gangtok, Sikkim. Property profile, room categories, and official specifications can be managed directly through the administration panel.',
    description:
      'Greenos Hotel is part of the C4 Hospitality managed portfolio in Gangtok, Sikkim. Detailed property descriptions, room categories, hotel amenities, meal plan offerings, and check-in schedules are intentionally kept editable so the C4 Hospitality team can publish verified property information directly from the admin panel without unverified specifications.',
    coverImage: BRAND_IMAGES.greenos,
    gallery: [BRAND_IMAGES.greenos, BRAND_IMAGES.suite, BRAND_IMAGES.dining],
    amenities: [],
    mealPlans: ['EP', 'CP', 'MAP', 'AP'],
    checkInTime: 'To be confirmed by reservation desk',
    checkOutTime: 'To be confirmed by reservation desk',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    mapQuery: 'Gangtok, Sikkim, India',
    mapEmbedUrl: '',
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
      'Kisa Residency is part of the C4 Hospitality portfolio in Lachen, North Sikkim. Rather than displaying unverified ratings or specifications, all property descriptions, room configurations, seasonal operating notes, amenities, and meal plans are configured directly inside the C4 Hospitality admin portal.',
    coverImage: BRAND_IMAGES.kisa,
    gallery: [BRAND_IMAGES.kisa, BRAND_IMAGES.suite, BRAND_IMAGES.dining],
    amenities: [],
    mealPlans: ['EP', 'CP', 'MAP', 'AP'],
    checkInTime: 'To be confirmed by reservation desk',
    checkOutTime: 'To be confirmed by reservation desk',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    mapQuery: 'Lachen, North Sikkim, India',
    mapEmbedUrl: '',
    isActive: true,
    displayOrder: 2,
  },
  {
    id: 'lha-hotel',
    slug: 'lha-hotel',
    name: 'Lha Hotel',
    location: 'Darjeeling, West Bengal, India',
    city: 'Darjeeling',
    region: 'West Bengal',
    country: 'India',
    shortDescription:
      'Represented by C4 Hospitality in Darjeeling, West Bengal. Verified property imagery, room details, and amenities are managed in the C4 admin panel.',
    description:
      'Lha Hotel is represented by C4 Hospitality in Darjeeling, West Bengal. Every detail on this page—from room categories and facilities to dining options, photography, and arrival policies—is structured for seamless updates by the C4 Hospitality management team once official property materials are uploaded.',
    coverImage: BRAND_IMAGES.lha,
    gallery: [BRAND_IMAGES.lha, BRAND_IMAGES.suite, BRAND_IMAGES.dining],
    amenities: [],
    mealPlans: ['EP', 'CP', 'MAP', 'AP'],
    checkInTime: 'To be confirmed by reservation desk',
    checkOutTime: 'To be confirmed by reservation desk',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    mapQuery: 'Darjeeling, West Bengal, India',
    mapEmbedUrl: '',
    isActive: true,
    displayOrder: 3,
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  companyName: 'C4 Hospitality',
  tagline: 'Connecting Exceptional Hotels With Exceptional Guests.',
  supportingLine: 'Your Trusted Partner in Hotel Sales, Marketing & Reservations.',
  phone: '[Official business phone to be updated]',
  whatsappNumber: '[Official WhatsApp number to be updated]',
  email: '[Official email address to be updated]',
  officeAddress: '[Registered office address to be updated]',
  businessHours: 'Monday to Saturday · Standard Reservation Desk Hours',
  instagramUrl: '',
  facebookUrl: '',
  linkedinUrl: '',
  notificationEmail: '[Admin notification email to be updated]',
  bookingPolicySummary:
    'All enquiries submitted through this website are reservation requests, not automatic confirmations. Availability, final tariff, meal plans, and cancellation terms are confirmed directly by the C4 Hospitality reservation team before any booking is finalized.',
};

export const DEFAULT_PAGE_CONTENT: SitePageContent = {
  heroHeadline: 'Elevating Hotel Experiences Through Strategic Hospitality Management.',
  heroSubheadline:
    'We connect exceptional hotels with the right guests through professional sales, marketing and reservation management.',
  aboutIntro:
    'C4 Hospitality is a dedicated hotel sales, marketing, representation, and reservation management company serving independent hotels and resorts across Sikkim, Darjeeling, and Northeast India. We act as the commercial extension of every partner property—bridging refined hospitality with disciplined distribution, guest communication, and reservation tracking.',
  visionText:
    'To be the most trusted hotel representation and commercial management partner in the Eastern Himalayas and Northeast India, recognized for integrity, regional expertise, and lasting guest relationships.',
  missionText:
    'To support partner hotels with structured sales outreach, brand positioning, confidential B2B contracting, and attentive reservation management that converts every genuine enquiry into a memorable stay.',
  philosophyText:
    'Every hotel holds a distinct sense of place. Rather than applying generic booking templates, we represent each property thoughtfully—respecting its local context, seasonal rhythms, and owner goals while giving guests clear, transparent reservation guidance.',
  servicesIntro:
    'Structured commercial and reservation representation tailored to boutique hotels, mountain lodges, and independent properties across Sikkim, Darjeeling, and Northeast India.',
  privacyPolicyText:
    'C4 Hospitality collects guest enquiry information—such as name, phone number, WhatsApp number, email address, stay dates, and room preferences—solely to respond to reservation requests, share availability quotations, and manage confirmed stays. Confidential hotel B2B rates and supplier contracts are restricted exclusively to authorized C4 Hospitality personnel. Contact details and data removal requests may be sent to our official email address once updated in Settings.',
  termsText:
    'Submitting a reservation enquiry on this website does not constitute a confirmed booking or binding contract. All reservations remain tentative until availability is verified, applicable terms and payment schedules are shared by the C4 Hospitality reservation team, and an official booking reference voucher is issued. Cancellation, amendment, and seasonal tariff policies vary by property and will be provided in writing prior to confirmation.',
};

export const ENQUIRY_CONFIRMATION_MESSAGE =
  'Thank you for contacting C4 Hospitality. Your reservation enquiry has been received. Our reservation team will contact you shortly to confirm availability and provide the best possible offer.';
