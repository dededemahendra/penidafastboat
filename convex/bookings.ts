import { query, mutation, internalMutation } from './_generated/server'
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

export const getById = query({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, args) => {
    const booking = await ctx.db.get(args.bookingId)
    if (!booking) return null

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
