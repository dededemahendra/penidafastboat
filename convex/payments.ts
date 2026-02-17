import { mutation, action } from './_generated/server'
import { api, internal } from './_generated/api'
import { v } from 'convex/values'
import {
  getSnapUrl,
  buildAuthHeader,
  generateOrderId,
} from './lib/midtrans'

// Placeholder payment simulation (fallback when Midtrans keys not configured)
export const simulatePayment = mutation({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId)
    if (!booking) throw new Error('Booking not found')

    if (booking.paymentStatus === 'paid') {
      throw new Error('Booking already paid')
    }

    const paidAt = Date.now()

    await ctx.runMutation(internal.bookings.updatePaymentStatus, {
      bookingId: args.bookingId,
      paymentStatus: 'paid',
      paymentMethod: 'simulated',
      paidAt,
    })

    // If round-trip, also pay the linked booking
    if (booking.linkedBookingId) {
      const linked = await ctx.db.get(booking.linkedBookingId)
      if (linked && linked.paymentStatus !== 'paid') {
        await ctx.runMutation(internal.bookings.updatePaymentStatus, {
          bookingId: booking.linkedBookingId,
          paymentStatus: 'paid',
          paymentMethod: 'simulated',
          paidAt,
        })
      }
    }

    return { success: true, bookingReference: booking.bookingReference }
  },
})

// Confirm payment after Snap success callback (client-side backup for webhook)
export const confirmPayment = mutation({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId)
    if (!booking) throw new Error('Booking not found')

    if (booking.paymentStatus === 'paid') {
      return { success: true, bookingReference: booking.bookingReference }
    }

    const paidAt = Date.now()

    await ctx.runMutation(internal.bookings.updatePaymentStatus, {
      bookingId: args.bookingId,
      paymentStatus: 'paid',
      paymentMethod: 'midtrans',
      midtransOrderId: booking.midtransOrderId,
      paidAt,
    })

    // If round-trip, also pay the linked booking
    if (booking.linkedBookingId) {
      const linked = await ctx.db.get(booking.linkedBookingId)
      if (linked && linked.paymentStatus !== 'paid') {
        await ctx.runMutation(internal.bookings.updatePaymentStatus, {
          bookingId: booking.linkedBookingId,
          paymentStatus: 'paid',
          paymentMethod: 'midtrans',
          midtransOrderId: booking.midtransOrderId,
          paidAt,
        })
      }
    }

    return { success: true, bookingReference: booking.bookingReference }
  },
})

// Create Midtrans Snap transaction token
export const createSnapToken = action({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, args) => {
    const booking = await ctx.runQuery(api.bookings.getById, {
      bookingId: args.bookingId,
    })
    if (!booking) throw new Error('Booking not found')
    if (booking.paymentStatus === 'paid') {
      throw new Error('Booking already paid')
    }

    // Calculate combined amount for round-trip
    let grossAmount = booking.totalPrice
    if (booking.linkedBooking && booking.linkedBooking.paymentStatus !== 'paid') {
      grossAmount += booking.linkedBooking.totalPrice
    }

    const orderId = generateOrderId(booking.bookingReference)

    // Store the order ID on booking(s)
    await ctx.runMutation(internal.bookings.updatePaymentStatus, {
      bookingId: args.bookingId,
      paymentStatus: 'pending',
      midtransOrderId: orderId,
    })

    if (booking.linkedBookingId) {
      await ctx.runMutation(internal.bookings.updatePaymentStatus, {
        bookingId: booking.linkedBookingId,
        paymentStatus: 'pending',
        midtransOrderId: orderId,
      })
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serverKey) throw new Error('MIDTRANS_SERVER_KEY not configured')
    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true'

    const firstPassenger = booking.passengers[0]
    const itemDetails = buildItemDetails(booking)

    const response = await fetch(getSnapUrl(isProduction), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: buildAuthHeader(serverKey),
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: grossAmount,
        },
        customer_details: {
          first_name: firstPassenger?.name ?? 'Guest',
          email: firstPassenger?.email ?? '',
          phone: firstPassenger?.phone ?? '',
        },
        item_details: itemDetails,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Midtrans API error: ${response.status} - ${errorText}`)
    }

    const data = (await response.json()) as {
      token: string
      redirect_url: string
    }
    return { token: data.token, redirectUrl: data.redirect_url }
  },
})

function buildItemDetails(booking: any) {
  const items: Array<{
    id: string
    price: number
    quantity: number
    name: string
  }> = []

  const label = booking.tripType === 'outbound' ? ' (Outbound)' : ''
  const perPersonPrice = Math.round(
    booking.basePrice / booking.passengers.length,
  )
  items.push({
    id: `ticket-${booking.bookingReference}`,
    price: perPersonPrice,
    quantity: booking.passengers.length,
    name: `${booking.route?.origin ?? ''} → ${booking.route?.destination ?? ''}${label}`.substring(0, 50),
  })
  if (booking.retributionFee > 0) {
    items.push({
      id: `retrib-${booking.bookingReference}`,
      price: booking.retributionFee,
      quantity: 1,
      name: 'Tourism retribution fee',
    })
  }

  // Add linked booking items for round-trip
  if (booking.linkedBooking && booking.linkedBooking.paymentStatus !== 'paid') {
    const lb = booking.linkedBooking
    const lbPerPerson = Math.round(lb.basePrice / lb.passengers.length)
    items.push({
      id: `ticket-${lb.bookingReference}`,
      price: lbPerPerson,
      quantity: lb.passengers.length,
      name: `${lb.route?.origin ?? ''} → ${lb.route?.destination ?? ''} (Return)`.substring(0, 50),
    })
    if (lb.retributionFee > 0) {
      items.push({
        id: `retrib-${lb.bookingReference}`,
        price: lb.retributionFee,
        quantity: 1,
        name: 'Tourism retribution fee (Return)',
      })
    }
  }

  return items
}
