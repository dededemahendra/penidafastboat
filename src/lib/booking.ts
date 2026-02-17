import {
  RETRIBUTION_FEE_PER_FOREIGN_PASSENGER,
  INDONESIAN_NATIONALITY,
} from './constants'

export function calculatePricing(
  basePrice: number,
  passengers: { nationality: string }[],
) {
  const totalPassengers = passengers.length
  const foreignPassengers = passengers.filter(
    (p) => p.nationality !== INDONESIAN_NATIONALITY,
  ).length

  const basePriceTotal = basePrice * totalPassengers
  const retributionFee = RETRIBUTION_FEE_PER_FOREIGN_PASSENGER * foreignPassengers
  const totalPrice = basePriceTotal + retributionFee

  return {
    basePriceTotal,
    retributionFee,
    totalPrice,
    foreignPassengers,
    totalPassengers,
  }
}

export function generateGuestId(): string {
  return `guest_${crypto.randomUUID()}`
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatBookingReference(ref: string): string {
  return ref.toUpperCase()
}
