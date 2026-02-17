import { query, mutation } from './_generated/server'
import { v } from 'convex/values'

export const getByUserId = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('userProfiles')
      .withIndex('by_userId', (q) => q.eq('userId', args.userId))
      .first()
  },
})

export const create = mutation({
  args: {
    userId: v.string(),
    role: v.union(
      v.literal('passenger'),
      v.literal('operator'),
      v.literal('government'),
    ),
    nationality: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if profile already exists
    const existing = await ctx.db
      .query('userProfiles')
      .withIndex('by_userId', (q) => q.eq('userId', args.userId))
      .first()

    if (existing) return existing._id

    return await ctx.db.insert('userProfiles', {
      userId: args.userId,
      role: args.role,
      nationality: args.nationality,
      createdAt: Date.now(),
    })
  },
})
