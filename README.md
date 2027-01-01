# C4 Hospitality — Website & Hotel Management ERP

**Strategic Hotel Sales, Marketing & Reservation Management**  
*Elevating Hospitality. Maximising Hotel Performance.*

C4 Hospitality is a full-featured React 19 + TypeScript + Vite web platform and hotel management ERP powered exclusively by **Supabase** (PostgreSQL, Authentication, Storage, Row Level Security, and Edge Functions).

## Key Features
- **Public Luxury Website**: Homepage, About Us, Our Hotels portfolio & dynamic property pages (Greenos Hotel – Gangtok, Kisa Residency – Lachen, Lha Hotel – Darjeeling), Services, Reservation Enquiry, Hotel Owner Partnership, Contact Us, Privacy/Terms/Cancellation/Cookie policies, and custom 404 page.
- **B2B Travel Agent Portal (`/b2b`)**: Supabase Auth sign-in for approved travel agencies, new agency application form, and authorized net agent tariffs view (strictly excluding confidential supplier B2B rates).
- **Protected Admin ERP (`/admin`)**: Separate administration layout with Dashboard Overview, Enquiries, Quotations (with PDF generation), Bookings (with atomic overbooking protection RPC & PDF vouchers), Hotel & Room Management, Inventory, B2B Contract Rates, Travel Agent Approvals & Partner Leads, Customers, Payments (with receipt PDFs), Hotel Settlements (commission calculation & PDF statement), Notifications, Reports & Excel/PDF exports, Staff & Audit Logs, Website CMS, and Company Settings.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons, Zod, React Hook Form, Recharts, jsPDF + AutoTable, SheetJS (`xlsx`).
- **Backend**: Supabase PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security (RLS), Edge Functions (`send-notification`).

## Documentation
- [SETUP_GUIDE.md](./SETUP_GUIDE.md) — Quick-start local setup
- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — Creating the Supabase project, running SQL migrations, Storage, Auth & Edge Functions
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Relational PostgreSQL tables, views, and RPC functions
- [SECURITY_GUIDE.md](./SECURITY_GUIDE.md) — RLS isolation, confidential rate protection, and secret handling
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) — Production build and static SPA hosting (Hostinger / Netlify / Vercel)
