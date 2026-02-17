export const LOCATIONS = [
  'Sanur',
  'Nusa Penida',
  'Nusa Lembongan',
  'Kusamba',
] as const

export type Location = (typeof LOCATIONS)[number]

export const RETRIBUTION_FEE_PER_FOREIGN_PASSENGER = 25000 // IDR
export const INDONESIAN_NATIONALITY = 'Indonesia'

export const NATIONALITIES = [
  'Indonesia',
  'Australia',
  'United States',
  'United Kingdom',
  'Germany',
  'France',
  'Netherlands',
  'Japan',
  'South Korea',
  'China',
  'Singapore',
  'Malaysia',
  'Canada',
  'New Zealand',
  'India',
  'Other',
] as const
