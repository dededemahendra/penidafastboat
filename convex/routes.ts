import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const list = query({
  args: {},
  handler: async (ctx) => {
    const routes = await ctx.db
      .query('routes')
      .withIndex('by_active', (q) => q.eq('isActive', true))
      .collect()
    return routes
  },
})

export const getPopularRoutes = query({
  args: {},
  handler: async (ctx) => {
    const routes = await ctx.db
      .query('routes')
      .withIndex('by_active', (q) => q.eq('isActive', true))
      .collect()

    const results = []

    for (const route of routes) {
      const schedules = await ctx.db
        .query('schedules')
        .withIndex('by_route_active', (q) =>
          q.eq('routeId', route._id).eq('isActive', true),
        )
        .collect()

      if (schedules.length === 0) continue

      const lowestPrice = Math.min(...schedules.map((s) => s.basePrice))
      const operatorIds = new Set(schedules.map((s) => s.tenantId.toString()))

      results.push({
        _id: route._id,
        origin: route.origin,
        destination: route.destination,
        durationMinutes: route.durationMinutes,
        startingPrice: lowestPrice,
        operatorCount: operatorIds.size,
        departureCount: schedules.length,
      })
    }

    return results.sort((a, b) => b.departureCount - a.departureCount).slice(0, 3)
  },
})

export const getHomeStats = query({
  args: {},
  handler: async (ctx) => {
    const routes = await ctx.db
      .query('routes')
      .withIndex('by_active', (q) => q.eq('isActive', true))
      .collect()

    const tenants = await ctx.db
      .query('tenants')
      .withIndex('by_active', (q) => q.eq('isActive', true))
      .collect()

    const bookings = await ctx.db.query('bookings').collect()
    const totalPassengers = bookings
      .filter((b) => b.bookingStatus === 'confirmed')
      .reduce((sum, b) => sum + b.passengers.length, 0)

    return {
      routeCount: routes.length,
      operatorCount: tenants.length,
      totalPassengers,
    }
  },
})

export const getUniqueLocations = query({
  args: {},
  handler: async (ctx) => {
    const routes = await ctx.db
      .query('routes')
      .withIndex('by_active', (q) => q.eq('isActive', true))
      .collect()

    const locations = new Set<string>()
    for (const route of routes) {
      locations.add(route.origin)
      locations.add(route.destination)
    }
    return Array.from(locations).sort()
  },
})

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query('routes').collect()
  },
})

export const create = mutation({
  args: {
    origin: v.string(),
    destination: v.string(),
    durationMinutes: v.number(),
    distanceKm: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert('routes', {
      origin: args.origin,
      destination: args.destination,
      durationMinutes: args.durationMinutes,
      distanceKm: args.distanceKm,
      isActive: true,
    })
  },
})

export const update = mutation({
  args: {
    routeId: v.id('routes'),
    origin: v.optional(v.string()),
    destination: v.optional(v.string()),
    durationMinutes: v.optional(v.number()),
    distanceKm: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { routeId, ...updates } = args
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined),
    )
    await ctx.db.patch(routeId, filtered)
  },
})

export const toggleActive = mutation({
  args: { routeId: v.id('routes') },
  handler: async (ctx, args) => {
    const route = await ctx.db.get(args.routeId)
    if (!route) throw new Error('Route not found')
    await ctx.db.patch(args.routeId, { isActive: !route.isActive })
  },
})

export const remove = mutation({
  args: { routeId: v.id('routes') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.routeId)
  },
})
