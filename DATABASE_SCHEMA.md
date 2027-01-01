# Database Schema Reference

All tables use UUID primary keys (or fixed text IDs for singleton settings/CMS rows), `NUMERIC(12,2)` for currency, foreign keys, indexes, and automatic `updated_at` triggers.

## Domains & Tables
- **Company & Access Control**: `roles`, `permissions`, `role_permissions`, `profiles`, `staff`, `activity_logs`, `company_settings`
- **Hotels & Rooms**: `hotels`, `hotel_contacts`, `hotel_rooms`, `room_amenities`, `hotel_amenities`, `hotel_images`, `meal_plans`, `hotel_policies`
- **Rates & Inventory**: `rate_seasons`, `hotel_rates`, `rate_validity`, `rate_supplements`, `room_inventory`, `inventory_blocks`, `rate_history`
- **Customers & Partners**: `customers`, `travel_agents`, `corporate_clients`, `hotel_partners`
- **Reservations & CRM**: `enquiries`, `enquiry_notes`, `quotations`, `quotation_items`, `bookings`, `booking_rooms`, `booking_guests`, `booking_status_history`, `booking_documents`
- **Accounts & Settlements**: `payments`, `refunds`, `expenses`, `commissions`, `hotel_settlements`, `financial_transactions`
- **Communication**: `notifications`, `email_logs`, `whatsapp_logs`, `follow_ups`
- **Website CMS & SEO**: `website_pages`, `website_content`, `website_media`, `testimonials`, `seo_settings`, `contact_messages`

## Safe Views & RPC Functions
- **`public.public_company_settings`**: Public-safe projection of `company_settings` excluding internal `notification_email`.
- **`public.agent_authorized_rates`**: Returns marked-up authorized rates for approved travel agents only, strictly hiding confidential supplier B2B tariffs.
- **`public.confirm_booking_atomic(...)`**: Locks `room_inventory` rows with `FOR UPDATE` inside a PostgreSQL transaction to prevent double-booking/overbooking on concurrent requests.
