-- C4 Hospitality ERP - Security Helpers, Atomic Transactions & Row Level Security (RLS)

-- ============================================================
-- 1. SECURITY DEFINER ROLE HELPERS (locked search_path)
-- ============================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role_code
  FROM public.profiles
  WHERE id = auth.uid() AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN (
    'super_admin','admin','reservation_manager','reservation_executive',
    'sales_manager','accounts_manager','marketing_executive'
  ), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('super_admin','admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_approved_agent()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.travel_agents ta
    WHERE ta.profile_id = auth.uid()
      AND ta.approval_status = 'approved'
  );
$$;

-- Safe public view so internal notification_email is never leaked to anonymous visitors
CREATE OR REPLACE VIEW public.public_company_settings AS
SELECT
  id,
  company_name,
  tagline,
  supporting_line,
  phone,
  whatsapp_number,
  email,
  office_address,
  business_hours,
  instagram_url,
  facebook_url,
  linkedin_url,
  booking_policy_summary,
  cancellation_policy_summary,
  payment_terms_summary
FROM public.company_settings
WHERE id = 'default';

GRANT SELECT ON public.public_company_settings TO anon, authenticated;

-- Safe B2B rate view exposing agent-facing net selling rates ONLY (hides supplier cost internals if desired)
CREATE OR REPLACE VIEW public.agent_authorized_rates AS
SELECT
  r.id,
  r.hotel_id,
  h.name AS hotel_name,
  r.room_id,
  r.room_category_name,
  r.season,
  r.meal_plan,
  r.valid_from,
  r.valid_until,
  ROUND(r.weekday_rate * (1 + r.agent_markup_percent / 100.0), 2) AS agent_weekday_rate,
  ROUND(r.weekend_rate * (1 + r.agent_markup_percent / 100.0), 2) AS agent_weekend_rate,
  CASE WHEN r.extra_bed_rate IS NOT NULL THEN ROUND(r.extra_bed_rate * (1 + r.agent_markup_percent / 100.0), 2) ELSE NULL END AS agent_extra_bed_rate,
  r.tax_percent,
  r.currency,
  r.special_conditions
FROM public.hotel_rates r
JOIN public.hotels h ON h.id = r.hotel_id
WHERE r.approval_status = 'approved'
  AND h.is_active = true
  AND (
    public.is_staff()
    OR (
      public.is_approved_agent()
      AND (
        EXISTS (
          SELECT 1 FROM public.travel_agents ta
          WHERE ta.profile_id = auth.uid()
            AND (cardinality(ta.authorized_hotel_ids) = 0 OR r.hotel_id = ANY(ta.authorized_hotel_ids))
        )
      )
    )
  );

GRANT SELECT ON public.agent_authorized_rates TO authenticated;

-- ============================================================
-- 2. ATOMIC INVENTORY CHECK & BOOKING CONFIRMATION (OVERBOOKING GUARD)
-- ============================================================

CREATE OR REPLACE FUNCTION public.confirm_booking_atomic(
  p_hotel_id UUID,
  p_room_id UUID,
  p_check_in DATE,
  p_check_out DATE,
  p_rooms INTEGER,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT,
  p_total_amount NUMERIC(12,2),
  p_advance_received NUMERIC(12,2) DEFAULT 0,
  p_meal_plan TEXT DEFAULT 'CP',
  p_adults INTEGER DEFAULT 2,
  p_children INTEGER DEFAULT 0,
  p_enquiry_id UUID DEFAULT NULL,
  p_remarks TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_day DATE;
  v_total_rooms INTEGER;
  v_inv RECORD;
  v_hotel RECORD;
  v_room RECORD;
  v_booking_id UUID;
  v_booking_ref TEXT;
  v_year INTEGER := EXTRACT(YEAR FROM current_date);
  v_seq INTEGER;
  v_balance NUMERIC(12,2);
  v_payment_status TEXT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: only active staff can confirm bookings.';
  END IF;

  IF p_check_out <= p_check_in OR p_rooms < 1 THEN
    RAISE EXCEPTION 'Invalid stay dates or room count.';
  END IF;

  SELECT * INTO v_hotel FROM public.hotels WHERE id = p_hotel_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hotel not found.';
  END IF;

  IF p_room_id IS NOT NULL THEN
    SELECT * INTO v_room FROM public.hotel_rooms WHERE id = p_room_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Room category not found.';
    END IF;
    v_total_rooms := v_room.total_inventory;

    -- Lock and verify every night inside the stay
    v_day := p_check_in;
    WHILE v_day < p_check_out LOOP
      SELECT * INTO v_inv
      FROM public.room_inventory
      WHERE room_id = p_room_id AND inventory_date = v_day
      FOR UPDATE;

      IF NOT FOUND THEN
        IF v_total_rooms < p_rooms THEN
          RAISE EXCEPTION 'Insufficient availability on % for room %', v_day, v_room.name;
        END IF;
        INSERT INTO public.room_inventory (hotel_id, room_id, inventory_date, total_rooms, confirmed_rooms)
        VALUES (p_hotel_id, p_room_id, v_day, v_total_rooms, p_rooms);
      ELSE
        IF (v_inv.total_rooms - v_inv.confirmed_rooms - v_inv.blocked_rooms - v_inv.maintenance_rooms) < p_rooms THEN
          RAISE EXCEPTION 'Insufficient availability on % for room %', v_day, v_room.name;
        END IF;
        UPDATE public.room_inventory
        SET confirmed_rooms = confirmed_rooms + p_rooms
        WHERE id = v_inv.id;
      END IF;
      v_day := v_day + 1;
    END LOOP;
  END IF;

  SELECT COALESCE(MAX(NULLIF(regexp_replace(booking_ref, '^C4H-' || v_year || '-', ''), '')::INTEGER), 0) + 1
  INTO v_seq
  FROM public.bookings
  WHERE booking_ref LIKE 'C4H-' || v_year || '-%';

  v_booking_ref := 'C4H-' || v_year || '-' || lpad(v_seq::TEXT, 4, '0');
  v_balance := GREATEST(0, p_total_amount - COALESCE(p_advance_received, 0));
  v_payment_status := CASE
    WHEN COALESCE(p_advance_received, 0) >= p_total_amount AND p_total_amount > 0 THEN 'Paid'
    WHEN COALESCE(p_advance_received, 0) > 0 THEN 'Partially Paid'
    ELSE 'Unpaid'
  END;

  INSERT INTO public.bookings (
    booking_ref, enquiry_id, customer_name, customer_phone, customer_email,
    hotel_id, hotel_name, hotel_location, room_id, room_category,
    check_in, check_out, rooms, adults, children, meal_plan,
    total_amount, advance_received, balance_amount, commission_percent,
    payment_status, booking_status, remarks, created_by
  ) VALUES (
    v_booking_ref, p_enquiry_id, p_customer_name, p_customer_phone, p_customer_email,
    p_hotel_id, v_hotel.name, v_hotel.location, p_room_id, v_room.name,
    p_check_in, p_check_out, p_rooms, p_adults, p_children, p_meal_plan,
    p_total_amount, COALESCE(p_advance_received, 0), v_balance, v_hotel.commission_percent,
    v_payment_status, 'Confirmed', p_remarks, auth.uid()
  )
  RETURNING id INTO v_booking_id;

  IF COALESCE(p_advance_received, 0) > 0 THEN
    INSERT INTO public.payments (
      booking_id, booking_ref, customer_name, hotel_name,
      payment_type, amount, payment_date, payment_mode, transaction_ref, remarks, recorded_by
    ) VALUES (
      v_booking_id, v_booking_ref, p_customer_name, v_hotel.name,
      'Advance', p_advance_received, current_date, 'Bank Transfer', 'Initial Advance',
      'Recorded atomically at booking confirmation', (SELECT email FROM public.profiles WHERE id = auth.uid())
    );
  END IF;

  IF p_enquiry_id IS NOT NULL THEN
    UPDATE public.enquiries
    SET status = 'Converted', converted_booking_id = v_booking_id
    WHERE id = p_enquiry_id;
  END IF;

  INSERT INTO public.commissions (booking_id, hotel_id, gross_amount, commission_percent, commission_amount, hotel_payable)
  VALUES (
    v_booking_id, p_hotel_id, p_total_amount, v_hotel.commission_percent,
    ROUND(p_total_amount * v_hotel.commission_percent / 100.0, 2),
    ROUND(p_total_amount * (1 - v_hotel.commission_percent / 100.0), 2)
  );

  RETURN jsonb_build_object('id', v_booking_id, 'booking_ref', v_booking_ref);
END;
$$;

-- ============================================================
-- 3. ENABLE ROW LEVEL SECURITY ON EVERY TABLE
-- ============================================================

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END;
$$;

-- Public catalogue read policies
CREATE POLICY "Public reads active hotels" ON public.hotels
  FOR SELECT USING ((is_active = true AND is_archived = false) OR public.is_staff() OR public.is_approved_agent());
CREATE POLICY "Admin manages hotels" ON public.hotels
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads active rooms" ON public.hotel_rooms
  FOR SELECT USING (is_active = true OR public.is_staff() OR public.is_approved_agent());
CREATE POLICY "Admin manages rooms" ON public.hotel_rooms
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads hotel images" ON public.hotel_images
  FOR SELECT USING (true);
CREATE POLICY "Admin manages hotel images" ON public.hotel_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads hotel amenities" ON public.hotel_amenities
  FOR SELECT USING (true);
CREATE POLICY "Admin manages hotel amenities" ON public.hotel_amenities
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads room amenities" ON public.room_amenities
  FOR SELECT USING (true);
CREATE POLICY "Admin manages room amenities" ON public.room_amenities
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads hotel policies" ON public.hotel_policies
  FOR SELECT USING (true);
CREATE POLICY "Admin manages hotel policies" ON public.hotel_policies
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads meal plans" ON public.meal_plans
  FOR SELECT USING (true);
CREATE POLICY "Admin manages meal plans" ON public.meal_plans
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads published content" ON public.website_content
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "Admin manages website content" ON public.website_content
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads published pages" ON public.website_pages
  FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "Admin manages website pages" ON public.website_pages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads approved testimonials" ON public.testimonials
  FOR SELECT USING (is_approved = true OR public.is_admin());
CREATE POLICY "Admin manages testimonials" ON public.testimonials
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads seo settings" ON public.seo_settings
  FOR SELECT USING (true);
CREATE POLICY "Admin manages seo settings" ON public.seo_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public reads website media" ON public.website_media
  FOR SELECT USING (true);
CREATE POLICY "Admin manages website media" ON public.website_media
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin manages company settings" ON public.company_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Public form INSERT-only policies (forced New/pending status)
CREATE POLICY "Anyone can submit reservation enquiry" ON public.enquiries
  FOR INSERT WITH CHECK (status = 'New');
CREATE POLICY "Staff reads enquiries" ON public.enquiries
  FOR SELECT USING (
    public.is_staff()
    OR (public.is_approved_agent() AND travel_agent_id IN (SELECT id FROM public.travel_agents WHERE profile_id = auth.uid()))
  );
CREATE POLICY "Staff updates enquiries" ON public.enquiries
  FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Admin deletes enquiries" ON public.enquiries
  FOR DELETE USING (public.is_admin());

CREATE POLICY "Anyone can submit hotel partnership enquiry" ON public.hotel_partners
  FOR INSERT WITH CHECK (status = 'New');
CREATE POLICY "Staff reads partner enquiries" ON public.hotel_partners
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages partner enquiries" ON public.hotel_partners
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Anyone can submit contact message" ON public.contact_messages
  FOR INSERT WITH CHECK (status = 'New');
CREATE POLICY "Staff reads contact messages" ON public.contact_messages
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages contact messages" ON public.contact_messages
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public can apply as travel agent" ON public.travel_agents
  FOR INSERT WITH CHECK (approval_status = 'pending');
CREATE POLICY "Agent reads own record or staff reads all" ON public.travel_agents
  FOR SELECT USING (public.is_staff() OR profile_id = auth.uid());
CREATE POLICY "Admin approves and manages travel agents" ON public.travel_agents
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- STRICT CONFIDENTIALITY: B2B supplier rates (NEVER public!)
CREATE POLICY "Staff reads supplier rates" ON public.hotel_rates
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages supplier rates" ON public.hotel_rates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Staff manages rate seasons" ON public.rate_seasons
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_admin());
CREATE POLICY "Staff reads rate history" ON public.rate_history
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin inserts rate history" ON public.rate_history
  FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Staff reads inventory" ON public.room_inventory
  FOR SELECT USING (public.is_staff() OR public.is_approved_agent());
CREATE POLICY "Staff updates inventory" ON public.room_inventory
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages inventory blocks" ON public.inventory_blocks
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- Profiles & RBAC (prevent self-role-escalation!)
CREATE POLICY "Users read own profile or admin reads all" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "Admin manages profiles" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Anyone reads role catalogue" ON public.roles
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admin manages roles" ON public.roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manages staff" ON public.staff
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin reads activity logs" ON public.activity_logs
  FOR SELECT USING (public.is_admin());
CREATE POLICY "Staff inserts activity logs" ON public.activity_logs
  FOR INSERT WITH CHECK (public.is_staff() AND actor_id = auth.uid());

-- Bookings, Customers, Quotations, Payments, Settlements
CREATE POLICY "Staff manages bookings or agent reads own" ON public.bookings
  FOR SELECT USING (
    public.is_staff()
    OR (public.is_approved_agent() AND travel_agent_id IN (SELECT id FROM public.travel_agents WHERE profile_id = auth.uid()))
  );
CREATE POLICY "Staff writes bookings" ON public.bookings
  FOR INSERT WITH CHECK (public.is_staff());
CREATE POLICY "Staff updates bookings" ON public.bookings
  FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Admin deletes bookings" ON public.bookings
  FOR DELETE USING (public.is_admin());

CREATE POLICY "Staff manages customers" ON public.customers
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages enquiry notes" ON public.enquiry_notes
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages quotations" ON public.quotations
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages quotation items" ON public.quotation_items
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages payments" ON public.payments
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages refunds" ON public.refunds
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages expenses" ON public.expenses
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Staff reads commissions" ON public.commissions
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages commissions" ON public.commissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manages hotel settlements" ON public.hotel_settlements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Staff reads own notifications" ON public.notifications
  FOR SELECT USING (public.is_staff() AND (recipient_id IS NULL OR recipient_id = auth.uid()));
CREATE POLICY "Staff updates own notifications" ON public.notifications
  FOR UPDATE USING (public.is_staff() AND (recipient_id IS NULL OR recipient_id = auth.uid()));
CREATE POLICY "Staff manages follow ups" ON public.follow_ups
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Admin reads email and whatsapp logs" ON public.email_logs
  FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin reads whatsapp logs" ON public.whatsapp_logs
  FOR SELECT USING (public.is_admin());
CREATE POLICY "Staff manages booking documents" ON public.booking_documents
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages booking rooms" ON public.booking_rooms
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff manages booking guests" ON public.booking_guests
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "Staff reads booking status history" ON public.booking_status_history
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages corporate clients" ON public.corporate_clients
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manages financial transactions" ON public.financial_transactions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manages hotel contacts" ON public.hotel_contacts
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Staff reads rate validity" ON public.rate_validity
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages rate validity" ON public.rate_validity
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Staff reads rate supplements" ON public.rate_supplements
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages rate supplements" ON public.rate_supplements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manages permissions" ON public.permissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manages role permissions" ON public.role_permissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
