import { z } from 'zod'

export const searchSchema = z.object({
  origin: z.string().min(1, 'Select origin'),
  destination: z.string().min(1, 'Select destination'),
  date: z.string().min(1, 'Select date'),
  passengers: z.coerce.number().min(1, 'At least 1 passenger').max(20, 'Max 20 passengers'),
  tripType: z.enum(['one-way', 'round-trip']).default('one-way'),
  returnDate: z.string().optional(),
})

export type SearchValues = z.infer<typeof searchSchema>

export const passengerSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  nationality: z.string().min(1, 'Nationality is required'),
  idNumber: z.string().min(4, 'ID/Passport number is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(8, 'Phone number is required'),
})

export type PassengerValues = z.infer<typeof passengerSchema>

export const bookingFormSchema = z.object({
  passengers: z.array(passengerSchema).min(1, 'At least 1 passenger required'),
})

export type BookingFormValues = z.infer<typeof bookingFormSchema>
