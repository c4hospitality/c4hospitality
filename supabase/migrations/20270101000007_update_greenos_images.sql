-- Update Hotel Greeno's (greenos-hotel) cover image, property gallery, and room photos
-- Uses authentic high-resolution photos extracted from the uploaded Property & Room PDFs
-- hosted under /assets/hotels/greenos/ in the deployed web app.
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

UPDATE public.hotels
SET
  cover_image = '/assets/hotels/greenos/exterior-twilight.jpg',
  gallery = '[
    "/assets/hotels/greenos/exterior-twilight.jpg",
    "/assets/hotels/greenos/exterior-day.jpg",
    "/assets/hotels/greenos/exterior-facade-sign.jpg",
    "/assets/hotels/greenos/lobby-reception.jpg",
    "/assets/hotels/greenos/lobby-lounge.jpg",
    "/assets/hotels/greenos/entrance-grand.jpg",
    "/assets/hotels/greenos/restaurant-dining.jpg",
    "/assets/hotels/greenos/elevator-staircase.jpg",
    "/assets/hotels/greenos/room-exec-premium-balcony-1.jpg",
    "/assets/hotels/greenos/room-executive-hillview.jpg",
    "/assets/hotels/greenos/room-super-deluxe.jpg"
  ]'::jsonb,
  updated_at = timezone('utc', now())
WHERE slug = 'greenos-hotel';

-- Update room category photos for Hotel Greeno's
WITH target_hotel AS (
  SELECT id FROM public.hotels WHERE slug = 'greenos-hotel' LIMIT 1
)
UPDATE public.hotel_rooms hr
SET
  images = CASE
    WHEN lower(hr.name) LIKE '%executive premium%' THEN '[
      "/assets/hotels/greenos/room-exec-premium-balcony-1.jpg",
      "/assets/hotels/greenos/room-exec-premium-balcony-2.jpg",
      "/assets/hotels/greenos/room-exec-premium-balcony-3.jpg",
      "/assets/hotels/greenos/room-bathroom.jpg"
    ]'::jsonb
    WHEN lower(hr.name) LIKE '%executive%' THEN '[
      "/assets/hotels/greenos/room-executive-hillview.jpg",
      "/assets/hotels/greenos/room-bathroom.jpg"
    ]'::jsonb
    WHEN lower(hr.name) LIKE '%super deluxe%' THEN '[
      "/assets/hotels/greenos/room-super-deluxe.jpg",
      "/assets/hotels/greenos/room-bathroom.jpg"
    ]'::jsonb
    ELSE hr.images
  END,
  updated_at = timezone('utc', now())
FROM target_hotel th
WHERE hr.hotel_id = th.id
  AND (
    lower(hr.name) LIKE '%executive premium%'
    OR lower(hr.name) LIKE '%executive%'
    OR lower(hr.name) LIKE '%super deluxe%'
  );
