-- Update Kisa Residency (kisa-residency, Lachen) cover image and gallery
-- Uses the 4 authentic uploaded photographs hosted under /assets/aistudio/.
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

UPDATE public.hotels
SET
  cover_image = '/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.20_86796e30.jpeg',
  gallery = '[
    "/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.20_86796e30.jpeg",
    "/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.23_df19ccb2.jpeg",
    "/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.21_a8d5ee9d.jpeg",
    "/assets/aistudio/WhatsApp_Image_2026-12-16_at_18.36.23__1__4c29ee35.jpeg"
  ]'::jsonb,
  updated_at = timezone('utc', now())
WHERE slug = 'kisa-residency';
