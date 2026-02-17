import { mutation } from './_generated/server'

// Run this once from the Convex dashboard to seed test data
export const seedData = mutation({
  args: {},
  handler: async (ctx) => {
    // Check if already seeded
    const existingRoutes = await ctx.db.query('routes').first()
    if (existingRoutes) {
      throw new Error('Data already seeded. Clear tables first if you want to re-seed.')
    }

    // Create routes
    const routes = [
      { origin: 'Sanur', destination: 'Nusa Penida', durationMinutes: 45, distanceKm: 18, isActive: true },
      { origin: 'Sanur', destination: 'Nusa Lembongan', durationMinutes: 30, distanceKm: 11, isActive: true },
      { origin: 'Kusamba', destination: 'Nusa Penida', durationMinutes: 20, distanceKm: 8, isActive: true },
      { origin: 'Kusamba', destination: 'Nusa Lembongan', durationMinutes: 35, distanceKm: 14, isActive: true },
      { origin: 'Nusa Penida', destination: 'Nusa Lembongan', durationMinutes: 15, distanceKm: 5, isActive: true },
      // Return routes
      { origin: 'Nusa Penida', destination: 'Sanur', durationMinutes: 45, distanceKm: 18, isActive: true },
      { origin: 'Nusa Lembongan', destination: 'Sanur', durationMinutes: 30, distanceKm: 11, isActive: true },
      { origin: 'Nusa Penida', destination: 'Kusamba', durationMinutes: 20, distanceKm: 8, isActive: true },
      { origin: 'Nusa Lembongan', destination: 'Kusamba', durationMinutes: 35, distanceKm: 14, isActive: true },
      { origin: 'Nusa Lembongan', destination: 'Nusa Penida', durationMinutes: 15, distanceKm: 5, isActive: true },
    ]

    const routeIds = []
    for (const route of routes) {
      const id = await ctx.db.insert('routes', route)
      routeIds.push({ id, ...route })
    }

    // Create tenants
    const now = Date.now()
    const tenant1 = await ctx.db.insert('tenants', {
      companyName: 'BlueWater Express',
      subdomain: 'bluewater',
      contact: { email: 'info@bluewater.id', phone: '+62812345678', address: 'Sanur Beach, Bali' },
      bankAccount: { accountName: 'PT BlueWater Express', accountNumber: '1234567890', bankName: 'BCA' },
      isActive: true,
      createdAt: now,
    })

    const tenant2 = await ctx.db.insert('tenants', {
      companyName: 'Angel Billabong',
      subdomain: 'angelbillabong',
      contact: { email: 'info@angelbillabong.id', phone: '+62898765432', address: 'Kusamba, Bali' },
      bankAccount: { accountName: 'PT Angel Billabong', accountNumber: '0987654321', bankName: 'Mandiri' },
      isActive: true,
      createdAt: now,
    })

    // Create vessels
    const vessel1 = await ctx.db.insert('vessels', {
      tenantId: tenant1,
      name: 'Blue Horizon',
      capacity: 80,
      registrationNumber: 'BL-001',
      isActive: true,
      createdAt: now,
    })

    const vessel2 = await ctx.db.insert('vessels', {
      tenantId: tenant1,
      name: 'Blue Wave',
      capacity: 60,
      registrationNumber: 'BL-002',
      isActive: true,
      createdAt: now,
    })

    const vessel3 = await ctx.db.insert('vessels', {
      tenantId: tenant2,
      name: 'Angel Star',
      capacity: 50,
      registrationNumber: 'AB-001',
      isActive: true,
      createdAt: now,
    })

    // Create schedules (daily, all week: [0,1,2,3,4,5,6])
    const allDays = [0, 1, 2, 3, 4, 5, 6]

    const schedulesData = [
      // BlueWater: Sanur -> Nusa Penida
      { tenantId: tenant1, routeId: routeIds[0].id, vesselId: vessel1, departureTime: '07:30', arrivalTime: '08:15', basePrice: 200000, totalSeats: 80 },
      { tenantId: tenant1, routeId: routeIds[0].id, vesselId: vessel2, departureTime: '10:00', arrivalTime: '10:45', basePrice: 200000, totalSeats: 60 },
      // BlueWater: Sanur -> Nusa Lembongan
      { tenantId: tenant1, routeId: routeIds[1].id, vesselId: vessel1, departureTime: '08:00', arrivalTime: '08:30', basePrice: 175000, totalSeats: 80 },
      // BlueWater: Nusa Penida -> Sanur (return)
      { tenantId: tenant1, routeId: routeIds[5].id, vesselId: vessel1, departureTime: '14:00', arrivalTime: '14:45', basePrice: 200000, totalSeats: 80 },
      // Angel Billabong: Kusamba -> Nusa Penida
      { tenantId: tenant2, routeId: routeIds[2].id, vesselId: vessel3, departureTime: '09:00', arrivalTime: '09:20', basePrice: 150000, totalSeats: 50 },
      { tenantId: tenant2, routeId: routeIds[2].id, vesselId: vessel3, departureTime: '13:00', arrivalTime: '13:20', basePrice: 150000, totalSeats: 50 },
      // Angel Billabong: Nusa Penida -> Kusamba (return)
      { tenantId: tenant2, routeId: routeIds[7].id, vesselId: vessel3, departureTime: '15:00', arrivalTime: '15:20', basePrice: 150000, totalSeats: 50 },
    ]

    for (const sched of schedulesData) {
      await ctx.db.insert('schedules', {
        ...sched,
        daysOfWeek: allDays,
        isActive: true,
        createdAt: now,
      })
    }

    return { message: 'Seed data created successfully!', routes: routeIds.length, tenants: 2, vessels: 3, schedules: schedulesData.length }
  },
})
