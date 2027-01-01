-- C4 Hospitality ERP - Idempotent Initial Seed Data (NO fabricated ratings, stats, or testimonials)

INSERT INTO public.roles (code, name, description) VALUES
  ('super_admin', 'Super Admin', 'Full platform ownership and security management'),
  ('admin', 'Administrator', 'Full operational, CMS, rate, and staff access'),
  ('reservation_manager', 'Reservation Manager', 'Manage enquiries, quotations, bookings, and inventory'),
  ('reservation_executive', 'Reservation Executive', 'Handle daily enquiries, follow-ups, and bookings'),
  ('sales_manager', 'Sales Manager', 'Manage partner outreach, B2B agents, and quotations'),
  ('accounts_manager', 'Accounts Manager', 'Manage payments, refunds, commissions, and settlements'),
  ('marketing_executive', 'Marketing Executive', 'Manage website CMS, media, and SEO settings'),
  ('hotel_partner', 'Hotel Partner', 'Read-only access to assigned property performance'),
  ('travel_agent', 'B2B Travel Agent', 'Portal access to approved rates and own reservations')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.meal_plans (code, name, description) VALUES
  ('EP', 'European Plan', 'Room only (no meals included)'),
  ('CP', 'Continental Plan', 'Room with breakfast'),
  ('MAP', 'Modified American Plan', 'Room with breakfast and one major meal (lunch or dinner)'),
  ('AP', 'American Plan', 'Room with breakfast, lunch, and dinner')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.hotels (
  slug, name, location, city, region, country, short_description, description,
  cover_image, gallery, amenities, meal_plans, check_in_time, check_out_time,
  map_query, is_active, display_order
) VALUES
(
  'greenos-hotel',
  'Greenos Hotel',
  'Gangtok, Sikkim, India',
  'Gangtok',
  'Sikkim',
  'India',
  'Represented by C4 Hospitality in Gangtok, Sikkim. Verified property profile, room categories, and official facilities are managed directly through the administration panel.',
  'Greenos Hotel is part of the C4 Hospitality represented portfolio in Gangtok, Sikkim. Detailed property descriptions, room categories, amenities, meal plans, and policies are kept editable inside the admin portal so only verified property details are published.',
  '/src/assets/images/hotel_greenos_gangtok_1798713727015.jpg',
  '["/src/assets/images/hotel_greenos_gangtok_1798713727015.jpg","/src/assets/images/suite_interior_luxury_1798713729164.jpg","/src/assets/images/dining_hospitality_lounge_1798713731761.jpg"]'::jsonb,
  '[]'::jsonb,
  '["EP","CP","MAP","AP"]'::jsonb,
  'To be confirmed by reservation desk',
  'To be confirmed by reservation desk',
  'Gangtok, Sikkim, India',
  true,
  1
),
(
  'kisa-residency',
  'Kisa Residency',
  'Lachen, North Sikkim, India',
  'Lachen',
  'North Sikkim',
  'India',
  'Represented by C4 Hospitality in Lachen, North Sikkim. Official room categories, seasonal operating notes, and facilities are maintained through the admin dashboard.',
  'Kisa Residency is part of the C4 Hospitality portfolio in Lachen, North Sikkim. Verified room categories, seasonal availability, amenities, and meal plans are configured directly inside the C4 Hospitality admin portal.',
  '/src/assets/images/hotel_kisa_lachen_1798713727737.jpg',
  '["/src/assets/images/hotel_kisa_lachen_1798713727737.jpg","/src/assets/images/suite_interior_luxury_1798713729164.jpg","/src/assets/images/dining_hospitality_lounge_1798713731761.jpg"]'::jsonb,
  '[]'::jsonb,
  '["EP","CP","MAP","AP"]'::jsonb,
  'To be confirmed by reservation desk',
  'To be confirmed by reservation desk',
  'Lachen, North Sikkim, India',
  true,
  2
),
(
  'lha-hotel',
  'Lha Hotel',
  'Darjeeling, West Bengal, India',
  'Darjeeling',
  'West Bengal',
  'India',
  'Represented by C4 Hospitality in Darjeeling, West Bengal. Verified property imagery, room details, and amenities are managed in the C4 admin panel.',
  'Lha Hotel is represented by C4 Hospitality in Darjeeling, West Bengal. Every detail—from room categories and facilities to dining, photography, and arrival policies—is structured for seamless updates by the C4 Hospitality management team.',
  '/src/assets/images/hotel_lha_darjeeling_1798713729503.jpg',
  '["/src/assets/images/hotel_lha_darjeeling_1798713729503.jpg","/src/assets/images/suite_interior_luxury_1798713729164.jpg","/src/assets/images/dining_hospitality_lounge_1798713731761.jpg"]'::jsonb,
  '[]'::jsonb,
  '["EP","CP","MAP","AP"]'::jsonb,
  'To be confirmed by reservation desk',
  'To be confirmed by reservation desk',
  'Darjeeling, West Bengal, India',
  true,
  3
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.company_settings (
  id, company_name, tagline, supporting_line, phone, whatsapp_number, email,
  office_address, business_hours, booking_policy_summary,
  cancellation_policy_summary, payment_terms_summary
) VALUES (
  'default',
  'C4 Hospitality',
  'Elevating Hospitality. Maximising Hotel Performance.',
  'Strategic Hotel Sales, Marketing & Reservation Management',
  '[Official business phone to be updated]',
  '[Official WhatsApp number to be updated]',
  '[Official email address to be updated]',
  '[Registered office address to be updated]',
  'Monday to Saturday · Standard Reservation Desk Hours',
  'All enquiries submitted through this website are reservation requests, not automatic confirmations. Availability, final tariff, meal plans, and cancellation terms are confirmed directly by the C4 Hospitality reservation team before any booking is finalized.',
  'Cancellation and amendment terms vary by property and season. Verified cancellation slabs are issued in writing on every quotation and booking confirmation voucher.',
  'Advance deposit confirms room inventory allocation. Balance payable terms are specified on the official quotation and booking voucher.'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.website_content (
  id, hero_headline, hero_subheadline, about_intro, vision_text, mission_text,
  philosophy_text, services_intro, privacy_policy_text, terms_text,
  cancellation_policy_text, cookie_policy_text, status
) VALUES (
  'pages',
  'Transforming Hotel Potential into Exceptional Performance.',
  'C4 Hospitality delivers strategic hotel sales, marketing, reservation and distribution solutions designed to maximise hotel performance and create sustainable business growth.',
  'C4 Hospitality is a dedicated hotel sales, marketing, representation, and reservation management company serving independent hotels and resorts across Sikkim, Darjeeling, and Northeast India.',
  'To be the most trusted hotel representation and commercial management partner in the Eastern Himalayas and Northeast India, recognized for integrity, regional expertise, and lasting guest relationships.',
  'To support partner hotels with structured sales outreach, brand positioning, confidential B2B contracting, and attentive reservation management that converts every genuine enquiry into a memorable stay.',
  'Every hotel holds a distinct sense of place. We represent each property thoughtfully—respecting its local context, seasonal rhythms, and owner goals while giving guests clear, transparent reservation guidance.',
  'Structured commercial, distribution, and reservation representation tailored to boutique hotels, mountain lodges, and independent properties across Sikkim, Darjeeling, and Northeast India.',
  'C4 Hospitality collects enquiry details solely to respond to reservation requests, prepare quotations, and manage confirmed stays. Confidential B2B supplier tariffs are restricted exclusively to authorized personnel.',
  'Submitting a reservation enquiry on this website does not constitute a confirmed booking. Reservations remain tentative until availability is verified, terms are shared, and an official booking confirmation voucher is issued.',
  'Cancellation, date-amendment, and no-show policies depend on the specific property, room category, and travel season. Peak-season and blackout-date bookings may carry stricter non-refundable conditions stated clearly on your quotation.',
  'This website uses essential storage solely for session authentication, navigation state, and optional analytics when configured by the administrator. No confidential payment or supplier rate data is stored in browser cookies.',
  'published'
) ON CONFLICT (id) DO NOTHING;
