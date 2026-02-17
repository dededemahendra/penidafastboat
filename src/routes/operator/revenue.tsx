import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  DollarSign,
  TrendingUp,
  Users,
  Receipt,
  BarChart3,
  MapPin,
  Calendar,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function daysAgoStr(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const Route = createFileRoute('/operator/revenue')({
  component: RevenuePage,
})

function RevenuePage() {
  const { tenantId } = useOperatorAuth()

  const [startDate, setStartDate] = useState(daysAgoStr(30))
  const [endDate, setEndDate] = useState(todayStr())

  const revenueByDay = useQuery(
    api.operator.getRevenueByDay,
    tenantId
      ? { tenantId, startDate: startDate || undefined, endDate: endDate || undefined }
      : 'skip',
  )

  const revenueByRoute = useQuery(
    api.operator.getRevenueByRoute,
    tenantId
      ? { tenantId, startDate: startDate || undefined, endDate: endDate || undefined }
      : 'skip',
  )

  const totalRevenue = revenueByDay?.reduce((sum, d) => sum + d.revenue, 0) || 0
  const totalBookings =
    revenueByDay?.reduce((sum, d) => sum + d.bookings, 0) || 0
  const totalPassengers =
    revenueByDay?.reduce((sum, d) => sum + d.passengers, 0) || 0
  const totalRetribution =
    revenueByRoute?.reduce((sum, r) => sum + r.retribution, 0) || 0
  const avgPerBooking = totalBookings > 0 ? totalRevenue / totalBookings : 0

  const statCards = [
    {
      title: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      icon: DollarSign,
    },
    {
      title: 'Total Bookings',
      value: totalBookings.toString(),
      icon: TrendingUp,
    },
    {
      title: 'Total Passengers',
      value: totalPassengers.toString(),
      icon: Users,
    },
    {
      title: 'Retribution Collected',
      value: formatCurrency(totalRetribution),
      icon: Receipt,
    },
  ]

  if (!tenantId) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
          <div className="h-5 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Revenue Reports</h1>
        <p className="mt-1 text-muted-foreground">
          Track your revenue, bookings, and retribution fees
        </p>
      </div>

      {/* Date Range */}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-1.5 flex items-center gap-1.5 text-xs">
            <Calendar className="h-3 w-3 text-muted-foreground" />
            From
          </Label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <Label className="mb-1.5 flex items-center gap-1.5 text-xs">
            <Calendar className="h-3 w-3 text-muted-foreground" />
            To
          </Label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{stat.title}</p>
                <p className="text-xl font-bold text-foreground">
                  {stat.value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Avg per booking */}
      {totalBookings > 0 && (
        <p className="text-sm text-muted-foreground">
          Average per booking:{' '}
          <span className="font-medium text-foreground">
            {formatCurrency(avgPerBooking)}
          </span>
        </p>
      )}

      {/* Revenue Chart */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <BarChart3 className="h-5 w-5 text-primary" />
            Daily Revenue
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          {revenueByDay && revenueByDay.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByDay}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="date"
                    className="text-xs"
                    tickFormatter={(v) => {
                      const d = new Date(v + 'T00:00:00')
                      return `${d.getDate()}/${d.getMonth() + 1}`
                    }}
                  />
                  <YAxis
                    className="text-xs"
                    tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(value as number),
                      'Revenue',
                    ]}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="oklch(0.6 0.2 260)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <BarChart3 className="h-6 w-6" />
              </div>
              <p className="text-sm">No revenue data for this period</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Route Breakdown */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5 text-primary" />
            Revenue by Route
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {revenueByRoute && revenueByRoute.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route</TableHead>
                  <TableHead>Bookings</TableHead>
                  <TableHead>Passengers</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Retribution</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revenueByRoute.map((row) => (
                  <TableRow key={row.route}>
                    <TableCell className="font-medium">{row.route}</TableCell>
                    <TableCell>{row.bookings}</TableCell>
                    <TableCell>{row.passengers}</TableCell>
                    <TableCell>{formatCurrency(row.revenue)}</TableCell>
                    <TableCell>{formatCurrency(row.retribution)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <MapPin className="h-6 w-6" />
              </div>
              <p className="text-sm">No route data for this period</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
