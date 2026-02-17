import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const search = query({
  args: {
    origin: v.string(),
    destination: v.string(),
    date: v.string(),
    passengers: v.number(),
  },
  handler: async (ctx, args) => {
    // Find matching routes
    const routes = await ctx.db
      .query('routes')
      .withIndex('by_active', (q) => q.eq('isActive', true))
      .collect()

    const matchingRoutes = routes.filter(
      (r) => r.origin === args.origin && r.destination === args.destination,
    )

    if (matchingRoutes.length === 0) return []

    // Get day of week for the selected date (0=Sunday, 6=Saturday)
    const dayOfWeek = new Date(args.date + 'T00:00:00').getDay()

    const results = []

    for (const route of matchingRoutes) {
      // Find active schedules for this route
      const schedules = await ctx.db
        .query('schedules')
        .withIndex('by_route_active', (q) =>
          q.eq('routeId', route._id).eq('isActive', true),
        )
        .collect()

      for (const schedule of schedules) {
        // Check if schedule runs on this day
        if (!schedule.daysOfWeek.includes(dayOfWeek)) continue

        // Calculate available seats
        const bookings = await ctx.db
          .query('bookings')
          .withIndex('by_schedule_date', (q) =>
            q.eq('scheduleId', schedule._id).eq('departureDate', args.date),
          )
          .collect()

        const bookedSeats = bookings
          .filter(
            (b) =>
              b.bookingStatus === 'confirmed' && b.paymentStatus !== 'failed',
          )
          .reduce((sum, b) => sum + b.passengers.length, 0)

        const availableSeats = schedule.totalSeats - bookedSeats

        if (availableSeats < args.passengers) continue

        // Get tenant and vessel info
        const tenant = await ctx.db.get(schedule.tenantId)
        const vessel = await ctx.db.get(schedule.vesselId)

        results.push({
          _id: schedule._id,
          departureTime: schedule.departureTime,
          arrivalTime: schedule.arrivalTime,
          basePrice: schedule.basePrice,
          totalSeats: schedule.totalSeats,
          availableSeats,
          route: {
            _id: route._id,
            origin: route.origin,
            destination: route.destination,
            durationMinutes: route.durationMinutes,
          },
          tenant: tenant
            ? {
                _id: tenant._id,
                companyName: tenant.companyName,
              }
            : null,
          vessel: vessel
            ? {
                _id: vessel._id,
                name: vessel.name,
              }
            : null,
        })
      }
    }

    // Sort by departure time
    results.sort((a, b) => a.departureTime.localeCompare(b.departureTime))

    return results
  },
})

export const getById = query({
  args: { scheduleId: v.id('schedules') },
  handler: async (ctx, args) => {
    const schedule = await ctx.db.get(args.scheduleId)
    if (!schedule) return null

    const route = await ctx.db.get(schedule.routeId)
    const tenant = await ctx.db.get(schedule.tenantId)
    const vessel = await ctx.db.get(schedule.vesselId)

    return {
      ...schedule,
      route: route
        ? {
            _id: route._id,
            origin: route.origin,
            destination: route.destination,
            durationMinutes: route.durationMinutes,
          }
        : null,
      tenant: tenant
        ? {
            _id: tenant._id,
            companyName: tenant.companyName,
          }
        : null,
      vessel: vessel
        ? {
            _id: vessel._id,
            name: vessel.name,
            capacity: vessel.capacity,
          }
        : null,
    }
  },
})

export const listByTenant = query({
  args: { tenantId: v.id('tenants') },
  handler: async (ctx, args) => {
    const schedules = await ctx.db
      .query('schedules')
      .withIndex('by_tenant_active', (q) => q.eq('tenantId', args.tenantId))
      .collect()

    const results = []
    for (const schedule of schedules) {
      const route = await ctx.db.get(schedule.routeId)
      const vessel = await ctx.db.get(schedule.vesselId)
      results.push({
        ...schedule,
        route: route
          ? { _id: route._id, origin: route.origin, destination: route.destination }
          : null,
        vessel: vessel
          ? { _id: vessel._id, name: vessel.name, capacity: vessel.capacity }
          : null,
      })
    }

    results.sort((a, b) => a.departureTime.localeCompare(b.departureTime))
    return results
  },
})

export const create = mutation({
  args: {
    tenantId: v.id('tenants'),
    routeId: v.id('routes'),
    vesselId: v.id('vessels'),
    departureTime: v.string(),
    arrivalTime: v.string(),
    daysOfWeek: v.array(v.number()),
    basePrice: v.number(),
    totalSeats: v.number(),
  },
  handler: async (ctx, args) => {
    // Validate vessel belongs to tenant
    const vessel = await ctx.db.get(args.vesselId)
    if (!vessel || vessel.tenantId !== args.tenantId) {
      throw new Error('Vessel does not belong to this operator')
    }

    return await ctx.db.insert('schedules', {
      ...args,
      isActive: true,
      createdAt: Date.now(),
    })
  },
})

export const update = mutation({
  args: {
    scheduleId: v.id('schedules'),
    departureTime: v.optional(v.string()),
    arrivalTime: v.optional(v.string()),
    daysOfWeek: v.optional(v.array(v.number())),
    basePrice: v.optional(v.number()),
    totalSeats: v.optional(v.number()),
    vesselId: v.optional(v.id('vessels')),
    routeId: v.optional(v.id('routes')),
  },
  handler: async (ctx, args) => {
    const { scheduleId, ...updates } = args
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined),
    )
    await ctx.db.patch(scheduleId, filtered)
  },
})

export const toggleActive = mutation({
  args: { scheduleId: v.id('schedules') },
  handler: async (ctx, args) => {
    const schedule = await ctx.db.get(args.scheduleId)
    if (!schedule) throw new Error('Schedule not found')
    await ctx.db.patch(args.scheduleId, { isActive: !schedule.isActive })
  },
})

export const remove = mutation({
  args: { scheduleId: v.id('schedules') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.scheduleId)
  },
})
