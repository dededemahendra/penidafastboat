import { query, mutation, internalMutation, internalQuery } from './_generated/server'
import { internal } from './_generated/api'
import { v } from 'convex/values'
import {
  RETRIBUTION_FEE_PER_FOREIGN_PASSENGER,
  BOOKING_REFERENCE_PREFIX,
  INDONESIAN_NATIONALITY,
} from './lib/constants'

function generateReference(date: string): string {
  const dateStr = date.replace(/-/g, '')
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `${BOOKING_REFERENCE_PREFIX}-${dateStr}-${code}`
}

export const create = mutation({
  args: {
    scheduleId: v.id('schedules'),
    departureDate: v.string(),
    passengers: v.array(
      v.object({
        name: v.string(),
        nationality: v.string(),
        idNumber: v.string(),
        email: v.string(),
        phone: v.string(),
      }),
    ),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const schedule = await ctx.db.get(args.scheduleId)
    if (!schedule) throw new Error('Schedule not found')

    const route = await ctx.db.get(schedule.routeId)
    if (!route) throw new Error('Route not found')

    // Validate seat availability
    const existingBookings = await ctx.db
      .query('bookings')
      .withIndex('by_schedule_date', (q) =>
        q.eq('scheduleId', args.scheduleId).eq('departureDate', args.departureDate),
      )
      .collect()

    const bookedSeats = existingBookings
      .filter(
        (b) => b.bookingStatus === 'confirmed' && b.paymentStatus !== 'failed',
      )
      .reduce((sum, b) => sum + b.passengers.length, 0)

    const availableSeats = schedule.totalSeats - bookedSeats
    if (availableSeats < args.passengers.length) {
      throw new Error(
        `Only ${availableSeats} seats available, but ${args.passengers.length} requested`,
      )
    }

    // Calculate pricing
    const foreignPassengers = args.passengers.filter(
      (p) => p.nationality !== INDONESIAN_NATIONALITY,
    ).length
    const basePrice = schedule.basePrice * args.passengers.length
    const retributionFee =
      RETRIBUTION_FEE_PER_FOREIGN_PASSENGER * foreignPassengers
    const totalPrice = basePrice + retributionFee

    // Generate unique booking reference
    let bookingReference = generateReference(args.departureDate)
    let existing = await ctx.db
      .query('bookings')
      .withIndex('by_reference', (q) => q.eq('bookingReference', bookingReference))
      .first()
    while (existing) {
      bookingReference = generateReference(args.departureDate)
      existing = await ctx.db
        .query('bookings')
        .withIndex('by_reference', (q) =>
          q.eq('bookingReference', bookingReference),
        )
        .first()
    }

    // Generate QR code data
    const qrCode = JSON.stringify({
      ref: bookingReference,
      date: args.departureDate,
      pax: args.passengers.length,
      route: `${route.origin} → ${route.destination}`,
    })

    const now = Date.now()
    const bookingId = await ctx.db.insert('bookings', {
      tenantId: schedule.tenantId,
      scheduleId: args.scheduleId,
      userId: args.userId,
      bookingReference,
      departureDate: args.departureDate,
      passengers: args.passengers,
      basePrice,
      retributionFee,
      totalPrice,
      paymentStatus: 'pending',
      bookingStatus: 'confirmed',
      isCheckedIn: false,
      qrCode,
      createdAt: now,
      updatedAt: now,
    })

    return { bookingId, bookingReference, totalPrice }
  },
})

const passengerValidator = v.object({
  name: v.string(),
  nationality: v.string(),
  idNumber: v.string(),
  email: v.string(),
  phone: v.string(),
})

async function createSingleBooking(
  ctx: any,
  args: {
    scheduleId: any
    departureDate: string
    passengers: Array<{
      name: string
      nationality: string
      idNumber: string
      email: string
      phone: string
    }>
    userId: string
    tripType: 'one-way' | 'outbound' | 'return'
    linkedBookingId?: any
  },
) {
  const schedule = await ctx.db.get(args.scheduleId)
  if (!schedule) throw new Error('Schedule not found')

  const route = await ctx.db.get(schedule.routeId)
  if (!route) throw new Error('Route not found')

  // Validate seat availability
  const existingBookings = await ctx.db
    .query('bookings')
    .withIndex('by_schedule_date', (q: any) =>
      q.eq('scheduleId', args.scheduleId).eq('departureDate', args.departureDate),
    )
    .collect()

  const bookedSeats = existingBookings
    .filter(
      (b: any) => b.bookingStatus === 'confirmed' && b.paymentStatus !== 'failed',
    )
    .reduce((sum: number, b: any) => sum + b.passengers.length, 0)

  const availableSeats = schedule.totalSeats - bookedSeats
  if (availableSeats < args.passengers.length) {
    throw new Error(
      `Only ${availableSeats} seats available on ${route.origin} → ${route.destination}, but ${args.passengers.length} requested`,
    )
  }

  // Calculate pricing
  const foreignPassengers = args.passengers.filter(
    (p) => p.nationality !== INDONESIAN_NATIONALITY,
  ).length
  const basePrice = schedule.basePrice * args.passengers.length
  const retributionFee =
    RETRIBUTION_FEE_PER_FOREIGN_PASSENGER * foreignPassengers
  const totalPrice = basePrice + retributionFee

  // Generate unique booking reference
  let bookingReference = generateReference(args.departureDate)
  let existing = await ctx.db
    .query('bookings')
    .withIndex('by_reference', (q: any) => q.eq('bookingReference', bookingReference))
    .first()
  while (existing) {
    bookingReference = generateReference(args.departureDate)
    existing = await ctx.db
      .query('bookings')
      .withIndex('by_reference', (q: any) =>
        q.eq('bookingReference', bookingReference),
      )
      .first()
  }

  // Generate QR code data
  const qrCode = JSON.stringify({
    ref: bookingReference,
    date: args.departureDate,
    pax: args.passengers.length,
    route: `${route.origin} → ${route.destination}`,
  })

  const now = Date.now()
  const bookingId = await ctx.db.insert('bookings', {
    tenantId: schedule.tenantId,
    scheduleId: args.scheduleId,
    userId: args.userId,
    bookingReference,
    departureDate: args.departureDate,
    passengers: args.passengers,
    basePrice,
    retributionFee,
    totalPrice,
    paymentStatus: 'pending' as const,
    bookingStatus: 'confirmed' as const,
    isCheckedIn: false,
    qrCode,
    tripType: args.tripType,
    linkedBookingId: args.linkedBookingId,
    createdAt: now,
    updatedAt: now,
  })

  return { bookingId, bookingReference, totalPrice }
}

export const createRoundTrip = mutation({
  args: {
    outboundScheduleId: v.id('schedules'),
    returnScheduleId: v.id('schedules'),
    outboundDate: v.string(),
    returnDate: v.string(),
    passengers: v.array(passengerValidator),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    // Create outbound booking
    const outbound = await createSingleBooking(ctx, {
      scheduleId: args.outboundScheduleId,
      departureDate: args.outboundDate,
      passengers: args.passengers,
      userId: args.userId,
      tripType: 'outbound',
    })

    // Create return booking linked to outbound
    const returnBooking = await createSingleBooking(ctx, {
      scheduleId: args.returnScheduleId,
      departureDate: args.returnDate,
      passengers: args.passengers,
      userId: args.userId,
      tripType: 'return',
      linkedBookingId: outbound.bookingId,
    })

    // Link outbound to return
    await ctx.db.patch(outbound.bookingId, {
      linkedBookingId: returnBooking.bookingId,
    })

    return {
      outboundBookingId: outbound.bookingId,
      returnBookingId: returnBooking.bookingId,
      outboundReference: outbound.bookingReference,
      returnReference: returnBooking.bookingReference,
      totalPrice: outbound.totalPrice + returnBooking.totalPrice,
    }
  },
})

async function enrichBooking(ctx: any, booking: any) {
  const schedule = await ctx.db.get(booking.scheduleId)
  const route = schedule ? await ctx.db.get(schedule.routeId) : null
  const tenant = await ctx.db.get(booking.tenantId)
  const vessel = schedule ? await ctx.db.get(schedule.vesselId) : null

  return {
    ...booking,
    schedule: schedule
      ? {
          departureTime: schedule.departureTime,
          arrivalTime: schedule.arrivalTime,
        }
      : null,
    route: route
      ? {
          origin: route.origin,
          destination: route.destination,
          durationMinutes: route.durationMinutes,
        }
      : null,
    tenant: tenant ? { companyName: tenant.companyName } : null,
    vessel: vessel ? { name: vessel.name } : null,
  }
}

export const getById = query({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId)
    if (!booking) return null

    const enriched = await enrichBooking(ctx, booking)

    // Load linked booking if present
    let linkedBooking = null
    if (booking.linkedBookingId) {
      const linked = await ctx.db.get(booking.linkedBookingId)
      if (linked) {
        linkedBooking = await enrichBooking(ctx, linked)
      }
    }

    return { ...enriched, linkedBooking }
  },
})

export const getByReference = query({
  args: { bookingReference: v.string() },
  handler: async (ctx, args) => {
    const booking = await ctx.db
      .query('bookings')
      .withIndex('by_reference', (q) =>
        q.eq('bookingReference', args.bookingReference),
      )
      .first()
    if (!booking) return null

    const enriched = await enrichBooking(ctx, booking)

    // Load linked booking if present
    let linkedBooking = null
    if (booking.linkedBookingId) {
      const linked = await ctx.db.get(booking.linkedBookingId)
      if (linked) {
        linkedBooking = await enrichBooking(ctx, linked)
      }
    }

    return { ...enriched, linkedBooking }
  },
})

export const listByUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const bookings = await ctx.db
      .query('bookings')
      .withIndex('by_user', (q) => q.eq('userId', args.userId))
      .order('desc')
      .collect()

    const results = []
    for (const booking of bookings) {
      const schedule = await ctx.db.get(booking.scheduleId)
      const route = schedule ? await ctx.db.get(schedule.routeId) : null
      const tenant = await ctx.db.get(booking.tenantId)

      results.push({
        _id: booking._id,
        bookingReference: booking.bookingReference,
        departureDate: booking.departureDate,
        passengers: booking.passengers,
        totalPrice: booking.totalPrice,
        paymentStatus: booking.paymentStatus,
        bookingStatus: booking.bookingStatus,
        createdAt: booking.createdAt,
        schedule: schedule
          ? {
              departureTime: schedule.departureTime,
              arrivalTime: schedule.arrivalTime,
            }
          : null,
        route: route
          ? { origin: route.origin, destination: route.destination }
          : null,
        tenant: tenant ? { companyName: tenant.companyName } : null,
      })
    }

    return results
  },
})

export const listByTenant = query({
  args: {
    tenantId: v.id('tenants'),
    dateFrom: v.optional(v.string()),
    dateTo: v.optional(v.string()),
    paymentStatus: v.optional(v.string()),
    bookingStatus: v.optional(v.string()),
    searchRef: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let bookings = await ctx.db
      .query('bookings')
      .withIndex('by_tenant', (q) => q.eq('tenantId', args.tenantId))
      .order('desc')
      .collect()

    // Apply filters
    if (args.dateFrom) {
      bookings = bookings.filter((b) => b.departureDate >= args.dateFrom!)
    }
    if (args.dateTo) {
      bookings = bookings.filter((b) => b.departureDate <= args.dateTo!)
    }
    if (args.paymentStatus) {
      bookings = bookings.filter((b) => b.paymentStatus === args.paymentStatus)
    }
    if (args.bookingStatus) {
      bookings = bookings.filter(
        (b) => b.bookingStatus === args.bookingStatus,
      )
    }
    if (args.searchRef) {
      const ref = args.searchRef.toUpperCase()
      bookings = bookings.filter((b) =>
        b.bookingReference.toUpperCase().includes(ref),
      )
    }

    const results = []
    for (const booking of bookings.slice(0, 100)) {
      const schedule = await ctx.db.get(booking.scheduleId)
      const route = schedule ? await ctx.db.get(schedule.routeId) : null

      results.push({
        ...booking,
        schedule: schedule
          ? {
              departureTime: schedule.departureTime,
              arrivalTime: schedule.arrivalTime,
            }
          : null,
        route: route
          ? { origin: route.origin, destination: route.destination }
          : null,
      })
    }

    return results
  },
})

export const checkIn = mutation({
  args: {
    bookingReference: v.string(),
    tenantId: v.id('tenants'),
  },
  handler: async (ctx, args) => {
    const booking = await ctx.db
      .query('bookings')
      .withIndex('by_reference', (q) =>
        q.eq('bookingReference', args.bookingReference),
      )
      .first()

    if (!booking) throw new Error('Booking not found')
    if (booking.tenantId !== args.tenantId) {
      throw new Error('This booking does not belong to your company')
    }
    if (booking.paymentStatus !== 'paid') {
      throw new Error('Booking payment is not completed')
    }
    if (booking.isCheckedIn) {
      throw new Error('Passenger already checked in')
    }
    if (booking.bookingStatus === 'cancelled') {
      throw new Error('Booking has been cancelled')
    }

    await ctx.db.patch(booking._id, {
      isCheckedIn: true,
      checkedInAt: Date.now(),
      updatedAt: Date.now(),
    })

    const schedule = await ctx.db.get(booking.scheduleId)
    const route = schedule ? await ctx.db.get(schedule.routeId) : null

    return {
      bookingReference: booking.bookingReference,
      departureDate: booking.departureDate,
      passengerCount: booking.passengers.length,
      passengers: booking.passengers,
      route: route
        ? { origin: route.origin, destination: route.destination }
        : null,
      schedule: schedule
        ? { departureTime: schedule.departureTime }
        : null,
    }
  },
})

export const cancelBooking = mutation({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId)
    if (!booking) throw new Error('Booking not found')
    if (booking.bookingStatus === 'cancelled') {
      throw new Error('Booking is already cancelled')
    }
    if (booking.isCheckedIn) {
      throw new Error('Cannot cancel — passenger already checked in')
    }

    const wasPaid = booking.paymentStatus === 'paid'

    await ctx.db.patch(args.bookingId, {
      bookingStatus: 'cancelled',
      paymentStatus: wasPaid ? 'refunded' : 'failed',
      updatedAt: Date.now(),
    })

    // Delete retribution record if payment was refunded
    if (wasPaid) {
      const retribution = await ctx.db
        .query('retributions')
        .withIndex('by_booking', (q) => q.eq('bookingId', args.bookingId))
        .first()
      if (retribution) {
        await ctx.db.delete(retribution._id)
      }
    }
  },
})

export const updatePaymentStatus = internalMutation({
  args: {
    bookingId: v.id('bookings'),
    paymentStatus: v.union(
      v.literal('pending'),
      v.literal('paid'),
      v.literal('failed'),
      v.literal('refunded'),
    ),
    paymentMethod: v.optional(v.string()),
    midtransOrderId: v.optional(v.string()),
    midtransTransactionId: v.optional(v.string()),
    paidAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId)
    if (!booking) throw new Error('Booking not found')

    await ctx.db.patch(args.bookingId, {
      paymentStatus: args.paymentStatus,
      paymentMethod: args.paymentMethod,
      midtransOrderId: args.midtransOrderId,
      midtransTransactionId: args.midtransTransactionId,
      paidAt: args.paidAt,
      updatedAt: Date.now(),
    })

    // Send booking confirmation email (only for one-way and outbound legs)
    if (args.paymentStatus === 'paid' && booking.tripType !== 'return') {
      const primaryPassenger = booking.passengers[0]
      if (primaryPassenger?.email) {
        console.log('[bookings] Scheduling confirmation email for', booking.bookingReference, '→', primaryPassenger.email)
        await ctx.scheduler.runAfter(0, internal.emails.sendBookingConfirmation, {
          bookingId: args.bookingId,
          toEmail: primaryPassenger.email,
          toName: primaryPassenger.name,
        })
      } else {
        console.warn('[bookings] No email address for booking', booking.bookingReference, '— skipping confirmation email')
      }
    }

    // Create retribution record if paid and there's a retribution fee
    if (args.paymentStatus === 'paid' && booking.retributionFee > 0) {
      const schedule = await ctx.db.get(booking.scheduleId)
      const route = schedule ? await ctx.db.get(schedule.routeId) : null

      const foreignPassengers = booking.passengers.filter(
        (p) => p.nationality !== INDONESIAN_NATIONALITY,
      ).length

      await ctx.db.insert('retributions', {
        bookingId: args.bookingId,
        tenantId: booking.tenantId,
        amount: booking.retributionFee,
        passengerCount: foreignPassengers,
        routeOrigin: route?.origin ?? '',
        routeDestination: route?.destination ?? '',
        collectedAt: Date.now(),
        status: 'collected',
      })
    }
  },
})

// Look up bookings by Midtrans order ID (used by webhook)
export const getByMidtransOrderId = internalQuery({
  args: { midtransOrderId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('bookings')
      .withIndex('by_midtrans_order', (q) =>
        q.eq('midtransOrderId', args.midtransOrderId),
      )
      .collect()
  },
})
