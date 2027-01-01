import { z } from 'zod';

export const reservationEnquirySchema = z
  .object({
    customerName: z.string().trim().min(2, 'Please enter your full name').max(160),
    mobileNumber: z.string().trim().min(7, 'Enter a valid mobile number').max(40),
    whatsappNumber: z.string().trim().max(40).optional(),
    email: z.string().trim().email('Enter a valid email address').max(200),
    hotelId: z.string().min(1, 'Please select a hotel'),
    hotelName: z.string().min(1),
    checkIn: z.string().min(8, 'Select a check-in date'),
    checkOut: z.string().min(8, 'Select a check-out date'),
    adults: z.number().int().min(1).max(50),
    children: z.number().int().min(0).max(30),
    rooms: z.number().int().min(1).max(50),
    roomCategory: z.string().trim().max(160).optional(),
    mealPlan: z.string().trim().max(60).optional(),
    specialRequests: z.string().trim().max(1500).optional(),
  })
  .refine((data) => data.checkOut > data.checkIn, {
    message: 'Check-out date must be after check-in date',
    path: ['checkOut'],
  });

export const partnerEnquirySchema = z.object({
  propertyName: z.string().trim().min(2, 'Enter the hotel name').max(160),
  location: z.string().trim().min(2, 'Enter the property location').max(200),
  ownerName: z.string().trim().min(2, 'Enter the contact person name').max(160),
  designation: z.string().trim().max(120).optional(),
  phone: z.string().trim().min(7, 'Enter a valid phone number').max(40),
  email: z.string().trim().email('Enter a valid email address').max(200),
  roomCount: z.number().int().min(1).max(2000).optional(),
  currentChannels: z.string().trim().max(500).optional(),
  servicesRequired: z.string().trim().max(500).optional(),
  message: z.string().trim().max(2000).optional(),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(160),
  email: z.string().trim().email('Enter a valid email address').max(200),
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().min(2, 'Enter a subject').max(160),
  message: z.string().trim().min(5, 'Please share a brief message').max(2000),
});

export const travelAgentApplicationSchema = z.object({
  agencyName: z.string().trim().min(2, 'Enter your travel agency name').max(160),
  contactPerson: z.string().trim().min(2, 'Enter contact person name').max(160),
  phone: z.string().trim().min(7, 'Enter a valid phone number').max(40),
  email: z.string().trim().email('Enter a valid business email').max(200),
  city: z.string().trim().max(120).optional(),
  gstNumber: z.string().trim().max(40).optional(),
  website: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(1000).optional(),
});
