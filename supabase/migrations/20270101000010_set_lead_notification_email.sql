-- C4 Hospitality ERP - Migration 10: Configure lead notification email (c4reservation@gmail.com)
-- and add in-app notification trigger for contact_messages.
-- Safe, repeatable, non-destructive migration.

UPDATE public.company_settings
SET
  notification_email = 'c4reservation@gmail.com',
  email = CASE
    WHEN COALESCE(TRIM(email), '') = '' OR TRIM(email) LIKE '[%' THEN 'c4reservation@gmail.com'
    ELSE email
  END,
  updated_at = timezone('utc', now())
WHERE id = 'default';

CREATE OR REPLACE FUNCTION public.notify_on_contact_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (category, title, message, entity_type, entity_id)
  VALUES (
    'enquiry',
    'New Contact Message: ' || NEW.subject,
    NEW.name || ' (' || NEW.email || ') sent a message via the website Contact form.',
    'contact_message',
    NEW.id::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_contact_message ON public.contact_messages;
CREATE TRIGGER trg_notify_contact_message
  AFTER INSERT ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_contact_message();
