import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const listByTenant = query({
  args: { tenantId: v.id('tenants') },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('vessels')
      .withIndex('by_tenant_active', (q) => q.eq('tenantId', args.tenantId))
      .collect()
  },
})

export const create = mutation({
  args: {
    tenantId: v.id('tenants'),
    name: v.string(),
    capacity: v.number(),
    registrationNumber: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert('vessels', {
      tenantId: args.tenantId,
      name: args.name,
      capacity: args.capacity,
      registrationNumber: args.registrationNumber,
      isActive: true,
      createdAt: Date.now(),
    })
  },
})

export const update = mutation({
  args: {
    vesselId: v.id('vessels'),
    name: v.optional(v.string()),
    capacity: v.optional(v.number()),
    registrationNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { vesselId, ...updates } = args
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined),
    )
    await ctx.db.patch(vesselId, filtered)
  },
})

export const toggleActive = mutation({
  args: { vesselId: v.id('vessels') },
  handler: async (ctx, args) => {
    const vessel = await ctx.db.get(args.vesselId)
    if (!vessel) throw new Error('Vessel not found')
    await ctx.db.patch(args.vesselId, { isActive: !vessel.isActive })
  },
})

export const remove = mutation({
  args: { vesselId: v.id('vessels') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.vesselId)
  },
})
