import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  // User Profiles (extends Better Auth user)
  userProfiles: defineTable({
    userId: v.string(), // Better Auth user ID
    role: v.union(
      v.literal('passenger'),
      v.literal('operator'),
      v.literal('government'),
    ),
    tenantId: v.optional(v.id('tenants')),
    nationality: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index('by_userId', ['userId'])
    .index('by_role', ['role']),

  // Boat Operators (Tenants)
  tenants: defineTable({
    companyName: v.string(),
    subdomain: v.string(),
    logo: v.optional(v.id('_storage')),
    contact: v.object({
      email: v.string(),
      phone: v.string(),
      address: v.string(),
    }),
    bankAccount: v.object({
      accountName: v.string(),
      accountNumber: v.string(),
      bankName: v.string(),
    }),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index('by_subdomain', ['subdomain'])
    .index('by_active', ['isActive']),

  // Vessels (Boats)
  vessels: defineTable({
    tenantId: v.id('tenants'),
    name: v.string(),
    capacity: v.number(),
    registrationNumber: v.string(),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index('by_tenant_active', ['tenantId', 'isActive']),

  // Routes
  routes: defineTable({
    origin: v.string(),
    destination: v.string(),
    durationMinutes: v.number(),
    distanceKm: v.number(),
    isActive: v.boolean(),
  }).index('by_active', ['isActive']),

  // Schedules
  schedules: defineTable({
    tenantId: v.id('tenants'),
    routeId: v.id('routes'),
    vesselId: v.id('vessels'),
    departureTime: v.string(),
    arrivalTime: v.string(),
    daysOfWeek: v.array(v.number()),
    basePrice: v.number(),
    totalSeats: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index('by_tenant_active', ['tenantId', 'isActive'])
    .index('by_route_active', ['routeId', 'isActive']),

  // Bookings
  bookings: defineTable({
    tenantId: v.id('tenants'),
    scheduleId: v.id('schedules'),
    userId: v.string(),
    bookingReference: v.string(),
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
    basePrice: v.number(),
    retributionFee: v.number(),
    totalPrice: v.number(),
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
    bookingStatus: v.union(
      v.literal('confirmed'),
      v.literal('cancelled'),
      v.literal('completed'),
    ),
    isCheckedIn: v.boolean(),
    checkedInAt: v.optional(v.number()),
    qrCode: v.string(),
    tripType: v.optional(
      v.union(
        v.literal('one-way'),
        v.literal('outbound'),
        v.literal('return'),
      ),
    ),
    linkedBookingId: v.optional(v.id('bookings')),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_tenant', ['tenantId'])
    .index('by_reference', ['bookingReference'])
    .index('by_user', ['userId'])
    .index('by_schedule_date', ['scheduleId', 'departureDate'])
    .index('by_payment_status', ['paymentStatus'])
    .index('by_midtrans_order', ['midtransOrderId']),

  // Retributions (Government Tracking)
  retributions: defineTable({
    bookingId: v.id('bookings'),
    tenantId: v.id('tenants'),
    amount: v.number(),
    passengerCount: v.number(),
    routeOrigin: v.string(),
    routeDestination: v.string(),
    collectedAt: v.number(),
    status: v.union(v.literal('collected'), v.literal('settled')),
    settledAt: v.optional(v.number()),
  })
    .index('by_booking', ['bookingId'])
    .index('by_tenant', ['tenantId'])
    .index('by_collected_date', ['collectedAt'])
    .index('by_status', ['status']),
})
