import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const getTenant = query({
  args: { tenantId: v.id('tenants') },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.tenantId)
  },
})

export const updateTenant = mutation({
  args: {
    tenantId: v.id('tenants'),
    companyName: v.optional(v.string()),
    subdomain: v.optional(v.string()),
    contact: v.optional(
      v.object({
        email: v.string(),
        phone: v.string(),
        address: v.string(),
      }),
    ),
    bankAccount: v.optional(
      v.object({
        accountName: v.string(),
        accountNumber: v.string(),
        bankName: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const { tenantId, ...updates } = args
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined),
    )
    await ctx.db.patch(tenantId, filtered)
  },
})

export const getDashboardStats = query({
  args: { tenantId: v.id('tenants') },
  handler: async (ctx, args) => {
    const bookings = await ctx.db
      .query('bookings')
      .withIndex('by_tenant', (q) => q.eq('tenantId', args.tenantId))
      .collect()

    const today = new Date().toISOString().split('T')[0]

    const totalBookings = bookings.length
    const totalRevenue = bookings
      .filter((b) => b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + b.totalPrice, 0)

    const todayBookings = bookings.filter(
      (b) => b.departureDate === today && b.bookingStatus === 'confirmed',
    )
    const passengersToday = todayBookings.reduce(
      (sum, b) => sum + b.passengers.length,
      0,
    )

    // Get today's schedules for available seats
    const dayOfWeek = new Date().getDay()
    const schedules = await ctx.db
      .query('schedules')
      .withIndex('by_tenant_active', (q) =>
        q.eq('tenantId', args.tenantId).eq('isActive', true),
      )
      .collect()

    const todaySchedules = schedules.filter((s) =>
      s.daysOfWeek.includes(dayOfWeek),
    )
    const totalSeatsToday = todaySchedules.reduce(
      (sum, s) => sum + s.totalSeats,
      0,
    )
    const bookedSeatsToday = todayBookings.reduce(
      (sum, b) => sum + b.passengers.length,
      0,
    )
    const availableSeatsToday = totalSeatsToday - bookedSeatsToday

    // Recent bookings (last 10)
    const recentBookings = bookings
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 10)

    const recentWithDetails = []
    for (const booking of recentBookings) {
      const schedule = await ctx.db.get(booking.scheduleId)
      const route = schedule ? await ctx.db.get(schedule.routeId) : null
      recentWithDetails.push({
        _id: booking._id,
        bookingReference: booking.bookingReference,
        departureDate: booking.departureDate,
        passengerCount: booking.passengers.length,
        totalPrice: booking.totalPrice,
        paymentStatus: booking.paymentStatus,
        bookingStatus: booking.bookingStatus,
        createdAt: booking.createdAt,
        route: route
          ? { origin: route.origin, destination: route.destination }
          : null,
      })
    }

    return {
      totalBookings,
      totalRevenue,
      passengersToday,
      availableSeatsToday,
      recentBookings: recentWithDetails,
    }
  },
})

export const getRecentActivity = query({
  args: { tenantId: v.id('tenants') },
  handler: async (ctx, args) => {
    const bookings = await ctx.db
      .query('bookings')
      .withIndex('by_tenant', (q) => q.eq('tenantId', args.tenantId))
      .collect()

    // Build activity timeline from bookings
    const activities: {
      type: 'booking' | 'payment' | 'checkin' | 'cancelled'
      message: string
      timestamp: number
      reference: string
    }[] = []

    for (const b of bookings) {
      const schedule = await ctx.db.get(b.scheduleId)
      const route = schedule ? await ctx.db.get(schedule.routeId) : null
      const routeStr = route
        ? `${route.origin} → ${route.destination}`
        : ''

      // Booking created
      activities.push({
        type: 'booking',
        message: `New booking ${b.bookingReference} — ${b.passengers.length} pax for ${routeStr} on ${b.departureDate}`,
        timestamp: b.createdAt,
        reference: b.bookingReference,
      })

      // Payment
      if (b.paymentStatus === 'paid' && b.paidAt) {
        activities.push({
          type: 'payment',
          message: `Payment received for ${b.bookingReference} — IDR ${b.totalPrice.toLocaleString()}`,
          timestamp: b.paidAt,
          reference: b.bookingReference,
        })
      }

      // Check-in
      if (b.isCheckedIn && b.checkedInAt) {
        activities.push({
          type: 'checkin',
          message: `Check-in completed for ${b.bookingReference} — ${b.passengers.length} pax`,
          timestamp: b.checkedInAt,
          reference: b.bookingReference,
        })
      }

      // Cancelled
      if (b.bookingStatus === 'cancelled') {
        activities.push({
          type: 'cancelled',
          message: `Booking ${b.bookingReference} was cancelled`,
          timestamp: b.updatedAt,
          reference: b.bookingReference,
        })
      }
    }

    // Sort newest first, take latest 20
    return activities
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 20)
  },
})

export const getRevenueByDay = query({
  args: {
    tenantId: v.id('tenants'),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const bookings = await ctx.db
      .query('bookings')
      .withIndex('by_tenant', (q) => q.eq('tenantId', args.tenantId))
      .collect()

    const paidBookings = bookings.filter((b) => b.paymentStatus === 'paid')

    // Default: last 30 days
    const end = args.endDate || new Date().toISOString().split('T')[0]
    const start =
      args.startDate ||
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]

    const filtered = paidBookings.filter(
      (b) => b.departureDate >= start && b.departureDate <= end,
    )

    // Group by date
    const byDay: Record<
      string,
      { revenue: number; bookings: number; passengers: number }
    > = {}
    for (const b of filtered) {
      if (!byDay[b.departureDate]) {
        byDay[b.departureDate] = { revenue: 0, bookings: 0, passengers: 0 }
      }
      byDay[b.departureDate].revenue += b.totalPrice
      byDay[b.departureDate].bookings += 1
      byDay[b.departureDate].passengers += b.passengers.length
    }

    // Convert to sorted array
    return Object.entries(byDay)
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date))
  },
})

export const getRevenueByRoute = query({
  args: {
    tenantId: v.id('tenants'),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const bookings = await ctx.db
      .query('bookings')
      .withIndex('by_tenant', (q) => q.eq('tenantId', args.tenantId))
      .collect()

    const end = args.endDate || new Date().toISOString().split('T')[0]
    const start =
      args.startDate ||
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]

    const paidBookings = bookings.filter(
      (b) =>
        b.paymentStatus === 'paid' &&
        b.departureDate >= start &&
        b.departureDate <= end,
    )

    // Group by route
    const byRoute: Record<
      string,
      { revenue: number; bookings: number; passengers: number; retribution: number }
    > = {}

    for (const b of paidBookings) {
      const schedule = await ctx.db.get(b.scheduleId)
      const route = schedule ? await ctx.db.get(schedule.routeId) : null
      const routeKey = route
        ? `${route.origin} → ${route.destination}`
        : 'Unknown'

      if (!byRoute[routeKey]) {
        byRoute[routeKey] = { revenue: 0, bookings: 0, passengers: 0, retribution: 0 }
      }
      byRoute[routeKey].revenue += b.totalPrice
      byRoute[routeKey].bookings += 1
      byRoute[routeKey].passengers += b.passengers.length
      byRoute[routeKey].retribution += b.retributionFee
    }

    return Object.entries(byRoute)
      .map(([route, data]) => ({ route, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
  },
})
