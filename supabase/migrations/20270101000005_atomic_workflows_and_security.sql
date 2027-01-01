-- C4 Hospitality ERP - Migration 05: Hardened Atomic Booking/Payment/Cancel RPCs,
-- Rate History Audit Trigger, Strict RLS Tightening, and Privilege Revocations.
-- Safe, repeatable, non-destructive migration (preserves existing production data).

-- ============================================================
-- 1. AUTOMATIC RATE HISTORY AUDIT TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION public.log_hotel_rate_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    INSERT INTO public.rate_history (rate_id, changed_by, previous_data, new_data)
    VALUES (NEW.id, auth.uid(), to_jsonb(OLD), to_jsonb(NEW));
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.rate_history (rate_id, changed_by, previous_data, new_data)
    VALUES (NEW.id, auth.uid(), '{}'::jsonb, to_jsonb(NEW));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_hotel_rates_audit ON public.hotel_rates;
CREATE TRIGGER trg_hotel_rates_audit
  AFTER INSERT OR UPDATE ON public.hotel_rates
  FOR EACH ROW EXECUTE FUNCTION public.log_hotel_rate_change();

-- ============================================================
-- 2. AUTOMATIC IN-APP NOTIFICATION TRIGGERS FOR PUBLIC LEADS
-- ============================================================

CREATE OR REPLACE FUNCTION public.notify_on_public_submission()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'enquiries' THEN
    INSERT INTO public.notifications (category, title, message, entity_type, entity_id)
    VALUES (
      'enquiry',
      'New Reservation Enquiry: ' || NEW.reference_number,
      NEW.customer_name || ' enquired for ' || NEW.hotel_name || ' (' || NEW.check_in || ' to ' || NEW.check_out || ', ' || NEW.rooms || ' room(s)).',
      'enquiry',
      NEW.id::text
    );
  ELSIF TG_TABLE_NAME = 'hotel_partners' THEN
    INSERT INTO public.notifications (category, title, message, entity_type, entity_id)
    VALUES (
      'partner',
      'New Hotel Partnership Lead: ' || NEW.hotel_name,
      NEW.contact_person || ' (' || NEW.location || ') submitted a partnership request.',
      'hotel_partner',
      NEW.id::text
    );
  ELSIF TG_TABLE_NAME = 'travel_agents' THEN
    INSERT INTO public.notifications (category, title, message, entity_type, entity_id)
    VALUES (
      'partner',
      'New B2B Agent Application: ' || NEW.agency_name,
      NEW.contact_person || ' (' || NEW.email || ') requested travel agent portal access.',
      'travel_agent',
      NEW.id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_enquiry ON public.enquiries;
CREATE TRIGGER trg_notify_enquiry
  AFTER INSERT ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_public_submission();

DROP TRIGGER IF EXISTS trg_notify_partner ON public.hotel_partners;
CREATE TRIGGER trg_notify_partner
  AFTER INSERT ON public.hotel_partners
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_public_submission();

DROP TRIGGER IF EXISTS trg_notify_agent ON public.travel_agents;
CREATE TRIGGER trg_notify_agent
  AFTER INSERT ON public.travel_agents
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_public_submission();

-- ============================================================
-- 3. HARDENED ATOMIC BOOKING CONFIRMATION (OVERBOOKING + REF GUARD)
-- ============================================================

-- Drop legacy 15-parameter overload from Migration 02 so it cannot be called to bypass room/lock guards
DROP FUNCTION IF EXISTS public.confirm_booking_atomic(UUID,UUID,DATE,DATE,INTEGER,TEXT,TEXT,TEXT,NUMERIC,NUMERIC,TEXT,INTEGER,INTEGER,UUID,TEXT);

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
  p_remarks TEXT DEFAULT NULL,
  p_b2b_tariff NUMERIC(12,2) DEFAULT NULL,
  p_payment_mode TEXT DEFAULT 'Bank Transfer',
  p_transaction_ref TEXT DEFAULT 'Initial Advance',
  p_booking_status TEXT DEFAULT 'Confirmed',
  p_travel_agent_id UUID DEFAULT NULL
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
  v_actor_email TEXT;
  v_nights INTEGER;
  v_effective_status TEXT;
BEGIN
  -- Authorization
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: only active staff can confirm bookings.';
  END IF;

  -- Input validation
  IF p_hotel_id IS NULL THEN
    RAISE EXCEPTION 'A valid hotel must be selected.';
  END IF;
  IF p_room_id IS NULL THEN
    RAISE EXCEPTION 'A valid room category must be selected to verify live inventory.';
  END IF;
  IF p_check_in IS NULL OR p_check_out IS NULL OR p_check_out <= p_check_in THEN
    RAISE EXCEPTION 'Check-out date must be after check-in date.';
  END IF;
  IF p_rooms IS NULL OR p_rooms < 1 OR p_rooms > 100 THEN
    RAISE EXCEPTION 'Room count must be between 1 and 100.';
  END IF;
  IF p_adults IS NULL OR p_adults < 1 THEN
    RAISE EXCEPTION 'At least 1 adult guest is required.';
  END IF;
  IF COALESCE(p_children, 0) < 0 THEN
    RAISE EXCEPTION 'Children count cannot be negative.';
  END IF;
  IF p_total_amount IS NULL OR p_total_amount < 0 THEN
    RAISE EXCEPTION 'Total booking amount cannot be negative.';
  END IF;
  IF COALESCE(p_advance_received, 0) < 0 THEN
    RAISE EXCEPTION 'Advance received cannot be negative.';
  END IF;
  IF COALESCE(p_advance_received, 0) > p_total_amount THEN
    RAISE EXCEPTION 'Advance received cannot exceed total booking amount.';
  END IF;
  IF p_b2b_tariff IS NOT NULL AND p_b2b_tariff < 0 THEN
    RAISE EXCEPTION 'B2B supplier tariff cannot be negative.';
  END IF;
  IF length(trim(COALESCE(p_customer_name, ''))) < 2 OR length(trim(COALESCE(p_customer_phone, ''))) < 7 THEN
    RAISE EXCEPTION 'Valid guest name and phone number are required.';
  END IF;

  v_effective_status := CASE
    WHEN p_booking_status IN ('Tentative','Awaiting Advance','Confirmed','Partially Paid','Fully Paid') THEN p_booking_status
    ELSE 'Confirmed'
  END;

  -- Validate hotel exists and is active
  SELECT * INTO v_hotel FROM public.hotels WHERE id = p_hotel_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hotel not found.';
  END IF;
  IF NOT v_hotel.is_active OR v_hotel.is_archived THEN
    RAISE EXCEPTION 'Hotel % is inactive or archived and cannot accept new bookings.', v_hotel.name;
  END IF;

  -- Validate room exists, is active, and belongs to the selected hotel (locked FOR UPDATE)
  SELECT * INTO v_room
  FROM public.hotel_rooms
  WHERE id = p_room_id AND hotel_id = p_hotel_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected room category does not belong to %.', v_hotel.name;
  END IF;
  IF NOT v_room.is_active THEN
    RAISE EXCEPTION 'Room category % is currently inactive.', v_room.name;
  END IF;

  v_total_rooms := v_room.total_inventory;
  v_nights := (p_check_out - p_check_in);

  -- Check and atomically deduct inventory for every single night inside the stay
  v_day := p_check_in;
  WHILE v_day < p_check_out LOOP
    SELECT * INTO v_inv
    FROM public.room_inventory
    WHERE room_id = p_room_id AND inventory_date = v_day
    FOR UPDATE;

    IF NOT FOUND THEN
      IF v_total_rooms < p_rooms THEN
        RAISE EXCEPTION 'Insufficient availability on % for room % (only % available, % requested).',
          v_day, v_room.name, v_total_rooms, p_rooms;
      END IF;
      INSERT INTO public.room_inventory (hotel_id, room_id, inventory_date, total_rooms, confirmed_rooms)
      VALUES (p_hotel_id, p_room_id, v_day, v_total_rooms, p_rooms);
    ELSE
      IF (v_inv.total_rooms - v_inv.confirmed_rooms - v_inv.blocked_rooms - v_inv.maintenance_rooms) < p_rooms THEN
        RAISE EXCEPTION 'Insufficient availability on % for room % (available: %, requested: %).',
          v_day,
          v_room.name,
          GREATEST(0, v_inv.total_rooms - v_inv.confirmed_rooms - v_inv.blocked_rooms - v_inv.maintenance_rooms),
          p_rooms;
      END IF;
      UPDATE public.room_inventory
      SET confirmed_rooms = confirmed_rooms + p_rooms
      WHERE id = v_inv.id;
    END IF;
    v_day := v_day + 1;
  END LOOP;

  -- Advisory transaction lock guarantees strictly unique sequential booking references under concurrency
  PERFORM pg_advisory_xact_lock(hashtext('c4_booking_ref_' || v_year::text));

  SELECT COALESCE(MAX(NULLIF(regexp_replace(booking_ref, '^C4H-' || v_year || '-', ''), '')::INTEGER), 0) + 1
  INTO v_seq
  FROM public.bookings
  WHERE booking_ref ~ ('^C4H-' || v_year || '-[0-9]+$');

  v_booking_ref := 'C4H-' || v_year || '-' || lpad(v_seq::TEXT, 4, '0');
  v_balance := ROUND(GREATEST(0, p_total_amount - COALESCE(p_advance_received, 0)), 2);
  v_payment_status := CASE
    WHEN p_total_amount > 0 AND COALESCE(p_advance_received, 0) >= p_total_amount THEN 'Paid'
    WHEN COALESCE(p_advance_received, 0) > 0 THEN 'Partially Paid'
    ELSE 'Unpaid'
  END;

  SELECT email INTO v_actor_email FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.bookings (
    booking_ref, enquiry_id, travel_agent_id, customer_name, customer_phone, customer_email,
    hotel_id, hotel_name, hotel_location, room_id, room_category,
    check_in, check_out, rooms, adults, children, meal_plan,
    b2b_tariff, total_amount, advance_received, balance_amount, commission_percent,
    payment_status, booking_status, remarks, created_by
  ) VALUES (
    v_booking_ref, p_enquiry_id, p_travel_agent_id, trim(p_customer_name), trim(p_customer_phone), NULLIF(trim(COALESCE(p_customer_email, '')), ''),
    p_hotel_id, v_hotel.name, v_hotel.location, p_room_id, v_room.name,
    p_check_in, p_check_out, p_rooms, p_adults, COALESCE(p_children, 0), COALESCE(p_meal_plan, 'CP'),
    p_b2b_tariff, p_total_amount, COALESCE(p_advance_received, 0), v_balance, v_hotel.commission_percent,
    v_payment_status, v_effective_status, p_remarks, auth.uid()
  )
  RETURNING id INTO v_booking_id;

  -- Record booking_rooms breakdown
  INSERT INTO public.booking_rooms (booking_id, room_id, room_category_name, rooms_count, nightly_rate)
  VALUES (
    v_booking_id,
    p_room_id,
    v_room.name,
    p_rooms,
    CASE WHEN v_nights > 0 AND p_rooms > 0 THEN ROUND(p_total_amount / (v_nights * p_rooms), 2) ELSE 0 END
  );

  -- Record primary guest record
  INSERT INTO public.booking_guests (booking_id, full_name, guest_type)
  VALUES (v_booking_id, trim(p_customer_name), 'adult');

  -- Record status history
  INSERT INTO public.booking_status_history (booking_id, previous_status, new_status, changed_by, note)
  VALUES (v_booking_id, NULL, v_effective_status, auth.uid(), 'Booking created atomically with inventory lock');

  -- Record initial advance payment + ledger transaction
  IF COALESCE(p_advance_received, 0) > 0 THEN
    INSERT INTO public.payments (
      booking_id, booking_ref, customer_name, hotel_name,
      payment_type, amount, payment_date, payment_mode, transaction_ref, remarks, recorded_by
    ) VALUES (
      v_booking_id, v_booking_ref, trim(p_customer_name), v_hotel.name,
      'Advance', p_advance_received, current_date, COALESCE(p_payment_mode, 'Bank Transfer'),
      COALESCE(NULLIF(trim(COALESCE(p_transaction_ref, '')), ''), 'Initial Advance'),
      'Recorded atomically at booking confirmation', COALESCE(v_actor_email, 'staff')
    );

    INSERT INTO public.financial_transactions (transaction_type, reference_id, hotel_id, amount, direction, occurred_on, description)
    VALUES ('receipt', v_booking_ref, p_hotel_id, p_advance_received, 'credit', current_date, 'Advance received for ' || v_booking_ref);
  END IF;

  -- Mark linked enquiry Converted
  IF p_enquiry_id IS NOT NULL THEN
    UPDATE public.enquiries
    SET status = 'Converted', converted_booking_id = v_booking_id
    WHERE id = p_enquiry_id;
  END IF;

  -- Record hotel commission accrual
  INSERT INTO public.commissions (booking_id, hotel_id, gross_amount, commission_percent, commission_amount, hotel_payable)
  VALUES (
    v_booking_id, p_hotel_id, p_total_amount, v_hotel.commission_percent,
    ROUND(p_total_amount * v_hotel.commission_percent / 100.0, 2),
    ROUND(p_total_amount * (1 - v_hotel.commission_percent / 100.0), 2)
  );

  -- Record internal notification
  INSERT INTO public.notifications (category, title, message, entity_type, entity_id)
  VALUES (
    'booking',
    'Booking ' || v_effective_status || ': ' || v_booking_ref,
    trim(p_customer_name) || ' · ' || v_hotel.name || ' (' || v_room.name || ', ' || p_check_in || ' to ' || p_check_out || ').',
    'booking',
    v_booking_id::text
  );

  RETURN jsonb_build_object(
    'id', v_booking_id,
    'booking_ref', v_booking_ref,
    'balance_amount', v_balance,
    'payment_status', v_payment_status,
    'booking_status', v_effective_status
  );
END;
$$;

-- ============================================================
-- 4. ATOMIC PAYMENT & REFUND TRANSACTION RPC
-- ============================================================

CREATE OR REPLACE FUNCTION public.record_payment_atomic(
  p_booking_id UUID,
  p_payment_type TEXT,
  p_amount NUMERIC(12,2),
  p_payment_date DATE,
  p_payment_mode TEXT,
  p_transaction_ref TEXT DEFAULT NULL,
  p_remarks TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking RECORD;
  v_payment_id UUID;
  v_actor_email TEXT;
  v_total_paid NUMERIC(12,2);
  v_total_refunded NUMERIC(12,2);
  v_net_received NUMERIC(12,2);
  v_balance NUMERIC(12,2);
  v_payment_status TEXT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: only active staff can record payments.';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.';
  END IF;
  IF p_payment_type NOT IN ('Advance','Second Payment','Final Payment','Balance Payment','Full Payment','Refund') THEN
    RAISE EXCEPTION 'Invalid payment type.';
  END IF;
  IF p_payment_mode NOT IN ('Bank Transfer','UPI','Cash','Cheque','Card','Payment Gateway','Other') THEN
    RAISE EXCEPTION 'Invalid payment mode.';
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  SELECT email INTO v_actor_email FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.payments (
    booking_id, booking_ref, customer_name, hotel_name,
    payment_type, amount, payment_date, payment_mode, transaction_ref, remarks, recorded_by
  ) VALUES (
    v_booking.id, v_booking.booking_ref, v_booking.customer_name, v_booking.hotel_name,
    p_payment_type, p_amount, COALESCE(p_payment_date, current_date), p_payment_mode,
    NULLIF(trim(COALESCE(p_transaction_ref, '')), ''), p_remarks, COALESCE(v_actor_email, 'staff')
  )
  RETURNING id INTO v_payment_id;

  IF p_payment_type = 'Refund' THEN
    INSERT INTO public.refunds (booking_id, payment_id, amount, refund_date, reason, status, transaction_ref, processed_by)
    VALUES (v_booking.id, v_payment_id, p_amount, COALESCE(p_payment_date, current_date), p_remarks, 'Processed', NULLIF(trim(COALESCE(p_transaction_ref, '')), ''), auth.uid());

    INSERT INTO public.financial_transactions (transaction_type, reference_id, hotel_id, amount, direction, occurred_on, description)
    VALUES ('refund', v_booking.booking_ref, v_booking.hotel_id, p_amount, 'debit', COALESCE(p_payment_date, current_date), 'Refund for ' || v_booking.booking_ref);
  ELSE
    INSERT INTO public.financial_transactions (transaction_type, reference_id, hotel_id, amount, direction, occurred_on, description)
    VALUES ('receipt', v_booking.booking_ref, v_booking.hotel_id, p_amount, 'credit', COALESCE(p_payment_date, current_date), p_payment_type || ' for ' || v_booking.booking_ref);
  END IF;

  -- Recalculate authoritative balance strictly inside PostgreSQL
  SELECT
    COALESCE(SUM(CASE WHEN payment_type <> 'Refund' THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN payment_type = 'Refund' THEN amount ELSE 0 END), 0)
  INTO v_total_paid, v_total_refunded
  FROM public.payments
  WHERE booking_id = v_booking.id;

  v_net_received := GREATEST(0, ROUND(v_total_paid - v_total_refunded, 2));
  v_balance := ROUND(GREATEST(0, v_booking.total_amount - v_net_received), 2);
  v_payment_status := CASE
    WHEN v_total_refunded > 0 AND v_net_received = 0 THEN 'Refunded'
    WHEN v_booking.total_amount > 0 AND v_net_received >= v_booking.total_amount THEN 'Paid'
    WHEN v_net_received > 0 THEN 'Partially Paid'
    ELSE 'Unpaid'
  END;

  UPDATE public.bookings
  SET advance_received = v_net_received,
      balance_amount = v_balance,
      payment_status = v_payment_status
  WHERE id = v_booking.id;

  INSERT INTO public.notifications (category, title, message, entity_type, entity_id)
  VALUES (
    'payment',
    p_payment_type || ' Recorded: ' || v_booking.booking_ref,
    'INR ' || p_amount::text || ' via ' || p_payment_mode || '. Updated balance: INR ' || v_balance::text || '.',
    'booking',
    v_booking.id::text
  );

  RETURN jsonb_build_object(
    'payment_id', v_payment_id,
    'net_received', v_net_received,
    'balance_amount', v_balance,
    'payment_status', v_payment_status
  );
END;
$$;

-- ============================================================
-- 5. ATOMIC BOOKING STATUS & CANCELLATION INVENTORY RELEASE RPC
-- ============================================================

CREATE OR REPLACE FUNCTION public.update_booking_status_atomic(
  p_booking_id UUID,
  p_new_status TEXT,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking RECORD;
  v_day DATE;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: only active staff can update booking status.';
  END IF;

  IF p_new_status NOT IN ('Tentative','Awaiting Advance','Confirmed','Partially Paid','Fully Paid','Checked In','Checked Out','Cancelled','No Show') THEN
    RAISE EXCEPTION 'Invalid booking status: %', p_new_status;
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  -- Release room inventory atomically if transitioning INTO Cancelled from an active status
  IF p_new_status = 'Cancelled' AND v_booking.booking_status <> 'Cancelled' AND v_booking.room_id IS NOT NULL THEN
    v_day := v_booking.check_in;
    WHILE v_day < v_booking.check_out LOOP
      UPDATE public.room_inventory
      SET confirmed_rooms = GREATEST(0, confirmed_rooms - v_booking.rooms)
      WHERE room_id = v_booking.room_id AND inventory_date = v_day;
      v_day := v_day + 1;
    END LOOP;
  END IF;

  -- Re-check and reserve room inventory if re-opening a Cancelled booking
  IF v_booking.booking_status = 'Cancelled' AND p_new_status <> 'Cancelled' AND v_booking.room_id IS NOT NULL THEN
    v_day := v_booking.check_in;
    WHILE v_day < v_booking.check_out LOOP
      UPDATE public.room_inventory
      SET confirmed_rooms = confirmed_rooms + v_booking.rooms
      WHERE room_id = v_booking.room_id
        AND inventory_date = v_day
        AND (total_rooms - confirmed_rooms - blocked_rooms - maintenance_rooms) >= v_booking.rooms;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient availability on % to reactivate booking %.', v_day, v_booking.booking_ref;
      END IF;
      v_day := v_day + 1;
    END LOOP;
  END IF;

  UPDATE public.bookings SET booking_status = p_new_status WHERE id = p_booking_id;

  INSERT INTO public.booking_status_history (booking_id, previous_status, new_status, changed_by, note)
  VALUES (p_booking_id, v_booking.booking_status, p_new_status, auth.uid(), COALESCE(p_note, 'Status updated'));

  IF p_new_status = 'Cancelled' THEN
    INSERT INTO public.notifications (category, title, message, entity_type, entity_id)
    VALUES (
      'cancellation',
      'Booking Cancelled: ' || v_booking.booking_ref,
      v_booking.customer_name || ' · ' || v_booking.hotel_name || ' inventory released.',
      'booking',
      v_booking.id::text
    );
  END IF;

  RETURN jsonb_build_object('id', p_booking_id, 'previous_status', v_booking.booking_status, 'new_status', p_new_status);
END;
$$;

-- ============================================================
-- 6. EXPLICIT PRIVILEGE REVOCATIONS ON SENSITIVE FUNCTIONS / VIEWS
-- ============================================================

REVOKE ALL ON FUNCTION public.confirm_booking_atomic(UUID,UUID,DATE,DATE,INTEGER,TEXT,TEXT,TEXT,NUMERIC,NUMERIC,TEXT,INTEGER,INTEGER,UUID,TEXT,NUMERIC,TEXT,TEXT,TEXT,UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_booking_atomic(UUID,UUID,DATE,DATE,INTEGER,TEXT,TEXT,TEXT,NUMERIC,NUMERIC,TEXT,INTEGER,INTEGER,UUID,TEXT,NUMERIC,TEXT,TEXT,TEXT,UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.record_payment_atomic(UUID,TEXT,NUMERIC,DATE,TEXT,TEXT,TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_payment_atomic(UUID,TEXT,NUMERIC,DATE,TEXT,TEXT,TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.update_booking_status_atomic(UUID,TEXT,TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_booking_status_atomic(UUID,TEXT,TEXT) TO authenticated;

REVOKE ALL ON TABLE public.agent_authorized_rates FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.agent_authorized_rates TO authenticated;

-- ============================================================
-- 7. TIGHTEN RLS POLICIES AGAINST PRIVILEGE / FIELD SPOOFING
-- ============================================================

DROP POLICY IF EXISTS "Staff manages rate seasons" ON public.rate_seasons;
CREATE POLICY "Staff reads rate seasons" ON public.rate_seasons
  FOR SELECT USING (public.is_staff());
CREATE POLICY "Admin manages rate seasons" ON public.rate_seasons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Anyone can submit reservation enquiry" ON public.enquiries;
CREATE POLICY "Anyone can submit reservation enquiry" ON public.enquiries
  FOR INSERT WITH CHECK (
    status = 'New'
    AND assigned_staff_id IS NULL
    AND converted_booking_id IS NULL
  );

DROP POLICY IF EXISTS "Public can apply as travel agent" ON public.travel_agents;
CREATE POLICY "Public can apply as travel agent" ON public.travel_agents
  FOR INSERT WITH CHECK (
    approval_status = 'pending'
    AND markup_percent = 10.00
    AND cardinality(authorized_hotel_ids) = 0
    AND approved_by IS NULL
    AND approved_at IS NULL
    AND (profile_id IS NULL OR profile_id = auth.uid())
  );

DROP POLICY IF EXISTS "Staff updates own notifications" ON public.notifications;
CREATE POLICY "Staff updates own notifications" ON public.notifications
  FOR UPDATE
  USING (public.is_staff() AND (recipient_id IS NULL OR recipient_id = auth.uid()))
  WITH CHECK (public.is_staff() AND (recipient_id IS NULL OR recipient_id = auth.uid()));
