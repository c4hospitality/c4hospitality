# C4 Hospitality — Firestore Security Specification

## 1. Data Invariants
1. **Confidential B2B Rates**: Documents in `hotel_rates` MUST NEVER be readable, listable, or writable by unauthenticated visitors or non-staff users.
2. **PII Isolation**: `customers`, `enquiries`, `bookings`, `payments`, `partner_enquiries`, and `contact_messages` contain guest PII (phone, WhatsApp, email, address). Unauthenticated users may ONLY `create` new `enquiries` (with `status == 'New'`), `partner_enquiries` (with `status == 'New'`), and `contact_messages` (with `status == 'New'`). They can never `get`, `list`, `update`, or `delete` them.
3. **Role Integrity**: Authenticated users cannot create or modify their own `role` or `isActive` flag in `profiles`. Only verified administrators can manage staff roles.
4. **Admin Email Verification**: Admin bootstrap check (`sndppradhan22@gmail.com`) strictly mandates `request.auth.token.email_verified == true`.
5. **Active Hotels Only on Public Site**: Public visitors can read `hotels` only when `resource.data.isActive == true`.
6. **Immutable Audit Logs**: `audit_logs` are append-only (`create` by staff/admin with `actorUid == request.auth.uid`, zero `update`/`delete`).
7. **Timestamp Integrity**: Every `create` validates `createdAt == request.time`; updates validate `updatedAt == request.time`.
8. **Size & Type Hardening**: Every string field enforces `.size()` bounds and IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Unauthenticated read/list of `/hotel_rates` -> `PERMISSION_DENIED`.
2. Unauthenticated read/list of `/enquiries` -> `PERMISSION_DENIED`.
3. Unauthenticated read/list of `/bookings` or `/customers` -> `PERMISSION_DENIED`.
4. Public enquiry create with spoofed `status: "Converted"` -> `PERMISSION_DENIED`.
5. Public enquiry create with extra shadow field `isVerified: true` -> `PERMISSION_DENIED`.
6. Public enquiry create with forged client timestamp `createdAt` -> `PERMISSION_DENIED`.
7. Public enquiry create with 5000-character `customerName` -> `PERMISSION_DENIED`.
8. Spoofed admin email with `email_verified: false` reading `/hotel_rates` -> `PERMISSION_DENIED`.
9. Staff user trying to delete a booking or hotel -> `PERMISSION_DENIED`.
10. Authenticated non-staff user creating their own profile with `role: "admin"` -> `PERMISSION_DENIED`.
11. Staff user trying to update or delete an `audit_logs` entry -> `PERMISSION_DENIED`.
12. Document ID poisoning with 500-char string containing illegal characters -> `PERMISSION_DENIED`.
