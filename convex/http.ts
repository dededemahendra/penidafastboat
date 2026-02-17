import { httpRouter } from 'convex/server'
import { httpAction } from './_generated/server'
import { internal } from './_generated/api'
import { betterAuthComponent, createAuth } from './auth'
import { verifySignature, mapTransactionStatus } from './lib/midtrans'

const http = httpRouter()
betterAuthComponent.registerRoutes(http, createAuth)

// Midtrans webhook notification endpoint
http.route({
  path: '/midtrans/notification',
  method: 'POST',
  handler: httpAction(async (ctx, request) => {
    try {
      const body = await request.json()

      const {
        order_id,
        status_code,
        gross_amount,
        signature_key,
        transaction_status,
        fraud_status,
        transaction_id,
        payment_type,
      } = body

      const serverKey = process.env.MIDTRANS_SERVER_KEY
      if (!serverKey) {
        console.error('MIDTRANS_SERVER_KEY not configured')
        return new Response('Server configuration error', { status: 500 })
      }

      const isValid = await verifySignature(
        order_id,
        status_code,
        gross_amount,
        serverKey,
        signature_key,
      )

      if (!isValid) {
        return new Response('Invalid signature', { status: 403 })
      }

      const paymentStatus = mapTransactionStatus(transaction_status, fraud_status)

      // Look up bookings by order ID (round-trip bookings share the same order ID)
      const bookings = await ctx.runQuery(
        internal.bookings.getByMidtransOrderId,
        { midtransOrderId: order_id },
      )

      if (!bookings || bookings.length === 0) {
        return new Response('OK', { status: 200 })
      }

      for (const booking of bookings) {
        if (booking.paymentStatus === 'paid') continue

        await ctx.runMutation(internal.bookings.updatePaymentStatus, {
          bookingId: booking._id,
          paymentStatus,
          paymentMethod: payment_type,
          midtransOrderId: order_id,
          midtransTransactionId: transaction_id,
          paidAt: paymentStatus === 'paid' ? Date.now() : undefined,
        })
      }

      return new Response('OK', { status: 200 })
    } catch (error) {
      console.error('Midtrans webhook error:', error)
      return new Response('Internal error', { status: 500 })
    }
  }),
})

export default http
