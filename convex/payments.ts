import { mutation } from './_generated/server'
import { internal } from './_generated/api'
import { v } from 'convex/values'

// Placeholder payment simulation until Midtrans is integrated
export const simulatePayment = mutation({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId)
    if (!booking) throw new Error('Booking not found')

    if (booking.paymentStatus === 'paid') {
      throw new Error('Booking already paid')
    }

    // Simulate payment success
    await ctx.runMutation(internal.bookings.updatePaymentStatus, {
      bookingId: args.bookingId,
      paymentStatus: 'paid',
      paymentMethod: 'simulated',
      paidAt: Date.now(),
    })

    return { success: true, bookingReference: booking.bookingReference }
  },
})
