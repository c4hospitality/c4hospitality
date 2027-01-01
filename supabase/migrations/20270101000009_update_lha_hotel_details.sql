-- Update Lha Hotel (LHA Hotels - Sammbhawa, Darjeeling) with verified public details
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

UPDATE public.hotels
SET
  location = '20/1/A, Gandhi Road, Opp. Himalayan Nursery School, Limbugaon, Darjeeling, West Bengal 734101, India',
  city = 'Darjeeling',
  region = 'West Bengal',
  country = 'India',
  short_description = 'Hillside property in Darjeeling located ~100 m from Mall Road / Chowrasta with Kanchenjunga and valley view rooms.',
  description = 'Lha Hotel (LHA Hotels – Sammbhawa) is situated on Gandhi Road in Limbugaon, Darjeeling, West Bengal (734101), approximately 100 metres from Mall Road and Chowrasta. The property features Premium Kanchenjunga View, Premium Valley / Town View, Deluxe Non-View, and Family rooms, complemented by a sun terrace with panoramic Himalayan views, on-site restaurant, elevator, free Wi-Fi, tour desk, and on-site parking.',
  amenities = '["Sun Terrace","Panoramic Kanchenjunga Views","On-site Restaurant","In-Room Dining","Free Wi-Fi","24-Hour Front Desk","Elevator","Concierge & Tour Desk","On-site Parking","Indoor Games & Lounge","CCTV Security"]'::jsonb,
  check_in_time = '2:00 PM',
  check_out_time = '11:00 AM',
  contact_phone = '+91 90461 37849',
  contact_email = 'reservations@lhahotels.com',
  map_query = 'LHA Hotels Sammbhawa, 20/1/A Gandhi Road, Limbugaon, Darjeeling, West Bengal 734101',
  updated_at = timezone('utc', now())
WHERE slug = 'lha-hotel';

-- Insert verified room categories for Lha Hotel (only if not already present)
-- total_inventory is left at 0 so the admin can enter exact live room counts.
WITH target_hotel AS (
  SELECT id FROM public.hotels WHERE slug = 'lha-hotel' LIMIT 1
),
rooms_to_add(name, description, max_occupancy, adult_capacity, child_capacity, amenities) AS (
  VALUES
    (
      'Premium Kanchenjunga View Room',
      'Spacious room with direct Kanchenjunga range and Darjeeling hill views, king bed, and complimentary Wi-Fi.',
      2, 2, 0,
      '["Kanchenjunga View","King Bed","Wi-Fi","Attached Bathroom"]'::jsonb
    ),
    (
      'Premium Valley / Town View Room',
      'Well-appointed room offering Darjeeling valley and town sunset views with modern essentials.',
      2, 2, 0,
      '["Valley View","Wi-Fi","Attached Bathroom"]'::jsonb
    ),
    (
      'Deluxe Non-View Room',
      'Comfortable and cost-effective room equipped with modern necessities for Darjeeling stays.',
      2, 2, 0,
      '["Wi-Fi","Attached Bathroom"]'::jsonb
    ),
    (
      'Family Room',
      'Spacious accommodation designed for families and small groups visiting Darjeeling.',
      4, 4, 0,
      '["Family Layout","Wi-Fi","Attached Bathroom"]'::jsonb
    )
)
INSERT INTO public.hotel_rooms (
  hotel_id,
  name,
  description,
  total_inventory,
  max_occupancy,
  adult_capacity,
  child_capacity,
  extra_bed_available,
  amenities,
  is_active
)
SELECT
  th.id,
  r.name,
  r.description,
  0,
  r.max_occupancy,
  r.adult_capacity,
  r.child_capacity,
  false,
  r.amenities,
  true
FROM target_hotel th
CROSS JOIN rooms_to_add r
WHERE NOT EXISTS (
  SELECT 1
  FROM public.hotel_rooms hr
  WHERE hr.hotel_id = th.id
    AND lower(hr.name) = lower(r.name)
);
