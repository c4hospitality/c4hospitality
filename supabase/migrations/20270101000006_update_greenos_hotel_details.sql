-- Update Greenos Hotel (Hotel Greeno's, Gangtok) with verified public details
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

UPDATE public.hotels
SET
  name = 'Hotel Greeno''s',
  location = 'NH31A, Near STCS Office, Deorali Bazar, Gangtok, Sikkim 737102, India',
  city = 'Gangtok',
  region = 'Sikkim',
  country = 'India',
  short_description = 'Boutique hotel located at Deorali Bazar on NH31A in Gangtok, ~0.8 km from Do-Drul Chorten and ~1.5 km from MG Marg Market.',
  description = 'Hotel Greeno''s (A Unit of Serene Blossom) is located on NH31A near the STCS Office in Deorali Bazar, Gangtok, Sikkim (737102). Conveniently positioned approximately 0.8 km from Do-Drul Chorten and 1.5 km from MG Marg Market, the property features Super Deluxe, Executive, Executive Premium, and Family rooms along with an on-site restaurant, complimentary Wi-Fi, parking, 24-hour front desk support, and power backup. Minimum check-in age is 18 years.',
  amenities = '["Free High-Speed Wi-Fi","On-site Restaurant","In-Room Dining","Parking","24-Hour Front Desk","CCTV Security","Room Service","Housekeeping","Power Backup"]'::jsonb,
  check_in_time = '1:00 PM – 2:00 PM',
  check_out_time = '10:30 AM – 11:00 AM',
  contact_phone = '+91 97491 73117',
  map_query = 'Hotel Greenos, NH31A, Near STCS Office, Deorali Bazar, Gangtok, Sikkim 737102',
  updated_at = timezone('utc', now())
WHERE slug = 'greenos-hotel';

-- Insert verified room categories for Greenos Hotel (only if not already present)
-- total_inventory is left at 0 so the admin can set the exact live room count.
WITH target_hotel AS (
  SELECT id FROM public.hotels WHERE slug = 'greenos-hotel' LIMIT 1
),
rooms_to_add(name, description, max_occupancy, adult_capacity, child_capacity, amenities) AS (
  VALUES
    (
      'Super Deluxe Room',
      'Well-appointed room with a double bed, attached bathroom with hot/cold running water, toiletries, and flat-screen TV.',
      2, 2, 0,
      '["Double Bed","Attached Bathroom","Hot & Cold Water","Toiletries","Flat-Screen TV","Wi-Fi"]'::jsonb
    ),
    (
      'Executive Room',
      'Comfortable executive accommodation with double bed, attached bathroom with hot/cold water, toiletries, and flat-screen TV.',
      2, 2, 0,
      '["Double Bed","Attached Bathroom","Hot & Cold Water","Toiletries","Flat-Screen TV","Wi-Fi"]'::jsonb
    ),
    (
      'Executive Premium Room',
      'Upgraded executive category featuring double bed, attached bathroom with hot/cold running water, toiletries, and flat-screen TV.',
      2, 2, 0,
      '["Double Bed","Attached Bathroom","Hot & Cold Water","Toiletries","Flat-Screen TV","Wi-Fi"]'::jsonb
    ),
    (
      'Family Room',
      'Spacious room suited for families and groups with double beds, attached bathroom with hot/cold running water, toiletries, and flat-screen TV.',
      4, 4, 0,
      '["Double Beds","Attached Bathroom","Hot & Cold Water","Toiletries","Flat-Screen TV","Wi-Fi"]'::jsonb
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
