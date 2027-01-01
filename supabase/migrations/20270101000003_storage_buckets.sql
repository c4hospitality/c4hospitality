-- C4 Hospitality ERP - Supabase Storage Buckets & Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('hotel-images', 'hotel-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
  ('room-images', 'room-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
  ('website-media', 'website-media', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
  ('booking-documents', 'booking-documents', false, 10485760, ARRAY['application/pdf','image/jpeg','image/png']),
  ('customer-documents', 'customer-documents', false, 10485760, ARRAY['application/pdf','image/jpeg','image/png']),
  ('company-documents', 'company-documents', false, 10485760, ARRAY['application/pdf','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png'])
ON CONFLICT (id) DO NOTHING;

-- Public read only on approved public media buckets
CREATE POLICY "Public read hotel/room/website media" ON storage.objects
  FOR SELECT USING (bucket_id IN ('hotel-images','room-images','website-media'));

CREATE POLICY "Admin upload/delete public media" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id IN ('hotel-images','room-images','website-media') AND public.is_admin())
  WITH CHECK (bucket_id IN ('hotel-images','room-images','website-media') AND public.is_admin());

-- Private documents: active staff only (use signed URLs for temporary sharing)
CREATE POLICY "Staff access private booking/customer docs" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id IN ('booking-documents','customer-documents') AND public.is_staff())
  WITH CHECK (bucket_id IN ('booking-documents','customer-documents') AND public.is_staff());

CREATE POLICY "Admin access company docs" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'company-documents' AND public.is_admin())
  WITH CHECK (bucket_id = 'company-documents' AND public.is_admin());
