import { query, mutation } from './_generated/server'
import { v } from 'convex/values'
import { INDONESIAN_NATIONALITY } from './lib/constants'

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    const retributions = await ctx.db.query('retributions').collect()
    const tenants = await ctx.db
      .query('tenants')
      .withIndex('by_active', (q) => q.eq('isActive', true))
      .collect()

    const totalCollected = retributions
      .filter((r) => r.status === 'collected')
      .reduce((sum, r) => sum + r.amount, 0)
    const totalSettled = retributions
      .filter((r) => r.status === 'settled')
      .reduce((sum, r) => sum + r.amount, 0)
    const totalForeignPassengers = retributions.reduce(
      (sum, r) => sum + r.passengerCount,
      0,
    )
    const pendingSettlement = totalCollected
    const totalRetribution = totalCollected + totalSettled

    // Recent retributions
    const recent = retributions
      .sort((a, b) => b.collectedAt - a.collectedAt)
      .slice(0, 10)

    const recentWithDetails = []
    for (const r of recent) {
      const tenant = await ctx.db.get(r.tenantId)
      const booking = await ctx.db.get(r.bookingId)
      recentWithDetails.push({
        _id: r._id,
        amount: r.amount,
        passengerCount: r.passengerCount,
        routeOrigin: r.routeOrigin,
        routeDestination: r.routeDestination,
        collectedAt: r.collectedAt,
        status: r.status,
        operatorName: tenant?.companyName || 'Unknown',
        bookingReference: booking?.bookingReference || '—',
      })
    }

    return {
      totalRetribution,
      pendingSettlement,
      totalSettled,
      totalForeignPassengers,
      activeOperators: tenants.length,
      recentRetributions: recentWithDetails,
    }
  },
})

export const getRetributions = query({
  args: {
    status: v.optional(v.string()),
    tenantId: v.optional(v.id('tenants')),
    dateFrom: v.optional(v.number()),
    dateTo: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let retributions = await ctx.db.query('retributions').collect()

    if (args.status && args.status !== 'all') {
      retributions = retributions.filter((r) => r.status === args.status)
    }
    if (args.tenantId) {
      retributions = retributions.filter((r) => r.tenantId === args.tenantId)
    }
    if (args.dateFrom) {
      retributions = retributions.filter((r) => r.collectedAt >= args.dateFrom!)
    }
    if (args.dateTo) {
      retributions = retributions.filter((r) => r.collectedAt <= args.dateTo!)
    }

    // Sort newest first
    retributions.sort((a, b) => b.collectedAt - a.collectedAt)

    const results = []
    for (const r of retributions.slice(0, 200)) {
      const tenant = await ctx.db.get(r.tenantId)
      const booking = await ctx.db.get(r.bookingId)
      results.push({
        ...r,
        operatorName: tenant?.companyName || 'Unknown',
        bookingReference: booking?.bookingReference || '—',
      })
    }

    return results
  },
})

export const settleRetribution = mutation({
  args: { retributionId: v.id('retributions') },
  handler: async (ctx, args) => {
    const r = await ctx.db.get(args.retributionId)
    if (!r) throw new Error('Retribution not found')
    if (r.status === 'settled') throw new Error('Already settled')

    await ctx.db.patch(args.retributionId, {
      status: 'settled',
      settledAt: Date.now(),
    })
  },
})

export const batchSettleRetributions = mutation({
  args: {
    tenantId: v.optional(v.id('tenants')),
    beforeDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let retributions = await ctx.db
      .query('retributions')
      .withIndex('by_status', (q) => q.eq('status', 'collected'))
      .collect()

    if (args.tenantId) {
      retributions = retributions.filter((r) => r.tenantId === args.tenantId)
    }
    if (args.beforeDate) {
      retributions = retributions.filter(
        (r) => r.collectedAt <= args.beforeDate!,
      )
    }

    const now = Date.now()
    let count = 0
    for (const r of retributions) {
      await ctx.db.patch(r._id, { status: 'settled', settledAt: now })
      count++
    }

    return { settled: count }
  },
})

export const getPassengerStats = query({
  args: {
    dateFrom: v.optional(v.string()),
    dateTo: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let bookings = await ctx.db
      .query('bookings')
      .filter((q) => q.eq(q.field('paymentStatus'), 'paid'))
      .collect()

    if (args.dateFrom) {
      bookings = bookings.filter((b) => b.departureDate >= args.dateFrom!)
    }
    if (args.dateTo) {
      bookings = bookings.filter((b) => b.departureDate <= args.dateTo!)
    }

    // By nationality
    const byNationality: Record<string, number> = {}
    // By route
    const byRoute: Record<string, { total: number; foreign: number }> = {}

    let totalPassengers = 0
    let foreignPassengers = 0
    let domesticPassengers = 0

    for (const booking of bookings) {
      const schedule = await ctx.db.get(booking.scheduleId)
      const route = schedule ? await ctx.db.get(schedule.routeId) : null
      const routeKey = route
        ? `${route.origin} → ${route.destination}`
        : 'Unknown'

      for (const p of booking.passengers) {
        totalPassengers++
        byNationality[p.nationality] = (byNationality[p.nationality] || 0) + 1

        if (!byRoute[routeKey]) {
          byRoute[routeKey] = { total: 0, foreign: 0 }
        }
        byRoute[routeKey].total++

        if (p.nationality !== INDONESIAN_NATIONALITY) {
          foreignPassengers++
          byRoute[routeKey].foreign++
        } else {
          domesticPassengers++
        }
      }
    }

    const nationalityBreakdown = Object.entries(byNationality)
      .map(([nationality, count]) => ({ nationality, count }))
      .sort((a, b) => b.count - a.count)

    const routeBreakdown = Object.entries(byRoute)
      .map(([route, data]) => ({ route, ...data }))
      .sort((a, b) => b.total - a.total)

    return {
      totalPassengers,
      foreignPassengers,
      domesticPassengers,
      nationalityBreakdown,
      routeBreakdown,
    }
  },
})

export const getOperatorCompliance = query({
  args: {},
  handler: async (ctx) => {
    const tenants = await ctx.db.query('tenants').collect()

    const results = []
    for (const tenant of tenants) {
      const bookings = await ctx.db
        .query('bookings')
        .withIndex('by_tenant', (q) => q.eq('tenantId', tenant._id))
        .collect()

      const paidBookings = bookings.filter((b) => b.paymentStatus === 'paid')
      const totalRevenue = paidBookings.reduce(
        (sum, b) => sum + b.totalPrice,
        0,
      )
      const totalBookings = bookings.length

      const retributions = await ctx.db
        .query('retributions')
        .withIndex('by_tenant', (q) => q.eq('tenantId', tenant._id))
        .collect()

      const retributionCollected = retributions.reduce(
        (sum, r) => sum + r.amount,
        0,
      )
      const unsettled = retributions
        .filter((r) => r.status === 'collected')
        .reduce((sum, r) => sum + r.amount, 0)
      const settled = retributions
        .filter((r) => r.status === 'settled')
        .reduce((sum, r) => sum + r.amount, 0)

      results.push({
        _id: tenant._id,
        companyName: tenant.companyName,
        isActive: tenant.isActive,
        totalBookings,
        totalRevenue,
        retributionCollected,
        unsettled,
        settled,
      })
    }

    return results.sort((a, b) => b.totalRevenue - a.totalRevenue)
  },
})

export const getRetributionByDay = query({
  args: {
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let retributions = await ctx.db.query('retributions').collect()

    const now = Date.now()
    const start = args.startDate || now - 30 * 24 * 60 * 60 * 1000
    const end = args.endDate || now

    retributions = retributions.filter(
      (r) => r.collectedAt >= start && r.collectedAt <= end,
    )

    // Group by day
    const byDay: Record<string, { collected: number; settled: number; count: number }> = {}
    for (const r of retributions) {
      const date = new Date(r.collectedAt).toISOString().split('T')[0]
      if (!byDay[date]) {
        byDay[date] = { collected: 0, settled: 0, count: 0 }
      }
      if (r.status === 'collected') {
        byDay[date].collected += r.amount
      } else {
        byDay[date].settled += r.amount
      }
      byDay[date].count++
    }

    return Object.entries(byDay)
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date))
  },
})
