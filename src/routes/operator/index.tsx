import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useOperatorAuth } from '@/lib/operator'
import { formatCurrency } from '@/lib/booking'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import {
  Ticket,
  DollarSign,
  Users,
  Armchair,
  CreditCard,
  QrCode,
  XCircle,
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  MapPin,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

const PIE_COLORS = [
  'oklch(0.6 0.2 260)',
  'oklch(0.65 0.18 45)',
  'oklch(0.6 0.2 160)',
  'oklch(0.65 0.15 330)',
  'oklch(0.7 0.15 200)',
  'oklch(0.55 0.2 30)',
]

const ACTIVITY_ICONS = {
  booking: Ticket,
  payment: CreditCard,
  checkin: QrCode,
  cancelled: XCircle,
}

const ACTIVITY_COLORS = {
  booking: 'text-blue-500 bg-blue-500/10',
  payment: 'text-green-500 bg-green-500/10',
  checkin: 'text-purple-500 bg-purple-500/10',
  cancelled: 'text-red-500 bg-red-500/10',
}

export const Route = createFileRoute('/operator/')({
  component: OperatorDashboard,
})

function OperatorDashboard() {
  const { tenantId } = useOperatorAuth()

  const stats = useQuery(
    api.operator.getDashboardStats,
    tenantId ? { tenantId } : 'skip',
  )
  const revenueData = useQuery(
    api.operator.getRevenueByDay,
    tenantId ? { tenantId } : 'skip',
  )
  const routeData = useQuery(
    api.operator.getRevenueByRoute,
    tenantId ? { tenantId } : 'skip',
  )
  const recentActivity = useQuery(
    api.operator.getRecentActivity,
    tenantId ? { tenantId } : 'skip',
  )

  function timeAgo(timestamp: number) {
    const diff = Date.now() - timestamp
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  if (!tenantId || !stats) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="h-8 w-40 animate-pulse rounded bg-muted" />
          <div className="h-5 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-lg bg-muted" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-lg bg-muted" />
          <div className="h-80 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Bookings',
      value: stats.totalBookings.toString(),
      icon: Ticket,
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      icon: DollarSign,
    },
    {
      title: 'Passengers Today',
      value: stats.passengersToday.toString(),
      icon: Users,
    },
    {
      title: 'Seats Available Today',
      value: stats.availableSeatsToday.toString(),
      icon: Armchair,
    },
  ]

  const bookingVolumeData = revenueData
    ? revenueData.map((d) => ({
        date: d.date,
        bookings: d.bookings,
        passengers: d.passengers,
      }))
    : []

  const routePieData = routeData
    ? routeData.map((r) => ({
        name: r.route.length > 25 ? r.route.slice(0, 25) + '...' : r.route,
        value: r.revenue,
      }))
    : []

  const routeBarData = routeData
    ? routeData.map((r) => ({
        route: r.route.length > 20 ? r.route.slice(0, 20) + '...' : r.route,
        revenue: r.revenue,
        passengers: r.passengers,
        retribution: r.retribution,
      }))
    : []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of your operations and performance
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <stat.icon className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.title}</p>
                <p className="text-lg font-bold text-foreground">
                  {stat.value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue Chart */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 px-4 py-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="h-4 w-4 text-primary" />
            Revenue (Last 30 Days)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {revenueData && revenueData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="date"
                    className="text-xs"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => {
                      const d = new Date(v + 'T00:00:00')
                      return `${d.getDate()}/${d.getMonth() + 1}`
                    }}
                  />
                  <YAxis
                    className="text-xs"
                    tick={{ fontSize: 11 }}
                    width={45}
                    tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value as number), 'Revenue']}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="oklch(0.6 0.2 260)"
                    fill="oklch(0.6 0.2 260 / 0.2)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
              <TrendingUp className="h-5 w-5" />
              <p className="text-xs">No revenue data yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two charts side by side */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Booking Volume */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="h-4 w-4 text-primary" />
              Booking Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {bookingVolumeData.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bookingVolumeData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="date"
                      className="text-xs"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => {
                        const d = new Date(v + 'T00:00:00')
                        return `${d.getDate()}/${d.getMonth() + 1}`
                      }}
                    />
                    <YAxis className="text-xs" tick={{ fontSize: 11 }} width={30} />
                    <Tooltip labelFormatter={(label) => `Date: ${label}`} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      dataKey="bookings"
                      fill="oklch(0.6 0.2 260)"
                      radius={[3, 3, 0, 0]}
                      name="Bookings"
                    />
                    <Bar
                      dataKey="passengers"
                      fill="oklch(0.65 0.18 45)"
                      radius={[3, 3, 0, 0]}
                      name="Passengers"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                <BarChart3 className="h-5 w-5" />
                <p className="text-xs">No booking data yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Revenue by Route Pie */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <PieChartIcon className="h-4 w-4 text-primary" />
              Revenue by Route
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {routePieData.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={routePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                      dataKey="value"
                      label={(props: any) =>
                        `${props.name} ${(props.percent * 100).toFixed(0)}%`
                      }
                      labelLine={false}
                      style={{ fontSize: 10 }}
                    >
                      {routePieData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [formatCurrency(value as number)]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                <PieChartIcon className="h-5 w-5" />
                <p className="text-xs">No route data yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Route Breakdown Bar */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 px-4 py-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-primary" />
            Route Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {routeBarData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={routeBarData} layout="vertical" margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    type="number"
                    className="text-xs"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                  />
                  <YAxis
                    type="category"
                    dataKey="route"
                    className="text-xs"
                    tick={{ fontSize: 11 }}
                    width={130}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value as number)]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="revenue"
                    fill="oklch(0.6 0.2 260)"
                    radius={[0, 3, 3, 0]}
                    name="Revenue"
                  />
                  <Bar
                    dataKey="retribution"
                    fill="oklch(0.65 0.18 45)"
                    radius={[0, 3, 3, 0]}
                    name="Retribution"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
              <MapPin className="h-5 w-5" />
              <p className="text-xs">No route performance data yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity + Recent Bookings side by side */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="h-4 w-4 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {!recentActivity || recentActivity.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                <Activity className="h-5 w-5" />
                <p className="text-xs">No activity yet</p>
              </div>
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {recentActivity.map((activity, i) => {
                  const Icon = ACTIVITY_ICONS[activity.type]
                  const colorClass = ACTIVITY_COLORS[activity.type]
                  return (
                    <div
                      key={`${activity.reference}-${activity.type}-${i}`}
                      className="flex items-start gap-2.5"
                    >
                      <div
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${colorClass}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-relaxed text-foreground">
                          {activity.message}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {timeAgo(activity.timestamp)}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Bookings */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Ticket className="h-4 w-4 text-primary" />
              Recent Bookings
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Pax</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Payment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentBookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      No bookings yet
                    </TableCell>
                  </TableRow>
                ) : (
                  stats.recentBookings.map((booking) => (
                    <TableRow key={booking._id}>
                      <TableCell className="font-mono text-sm">
                        {booking.bookingReference}
                      </TableCell>
                      <TableCell>
                        {booking.route
                          ? `${booking.route.origin} → ${booking.route.destination}`
                          : '—'}
                      </TableCell>
                      <TableCell>{booking.departureDate}</TableCell>
                      <TableCell>{booking.passengerCount}</TableCell>
                      <TableCell>{formatCurrency(booking.totalPrice)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            booking.paymentStatus === 'paid'
                              ? 'default'
                              : booking.paymentStatus === 'pending'
                                ? 'secondary'
                                : 'destructive'
                          }
                        >
                          {booking.paymentStatus.charAt(0).toUpperCase() +
                            booking.paymentStatus.slice(1)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
