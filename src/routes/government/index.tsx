import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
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
import { Receipt, Clock, Users, Building2 } from 'lucide-react'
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
  'oklch(0.6 0.15 280)',
  'oklch(0.7 0.1 100)',
]

export const Route = createFileRoute('/government/')({
  component: GovernmentDashboard,
})

function GovernmentDashboard() {
  const stats = useQuery(api.government.getDashboardStats)
  const chartData = useQuery(api.government.getRetributionByDay, {})
  const passengerStats = useQuery(api.government.getPassengerStats, {})
  const operatorData = useQuery(api.government.getOperatorCompliance)

  if (!stats) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Retribution',
      value: formatCurrency(stats.totalRetribution),
      icon: Receipt,
    },
    {
      title: 'Pending Settlement',
      value: formatCurrency(stats.pendingSettlement),
      icon: Clock,
    },
    {
      title: 'Foreign Passengers',
      value: stats.totalForeignPassengers.toString(),
      icon: Users,
    },
    {
      title: 'Active Operators',
      value: stats.activeOperators.toString(),
      icon: Building2,
    },
  ]

  // Prepare pie chart data for nationality
  const nationalityPieData = passengerStats
    ? passengerStats.nationalityBreakdown.slice(0, 8).map((n) => ({
        name: n.nationality,
        value: n.count,
      }))
    : []

  // Operator revenue comparison bar chart
  const operatorBarData = operatorData
    ? operatorData.map((op) => ({
        name: op.companyName.length > 15
          ? op.companyName.slice(0, 15) + '...'
          : op.companyName,
        revenue: op.totalRevenue,
        retribution: op.retributionCollected,
        unsettled: op.unsettled,
      }))
    : []

  // Domestic vs Foreign donut data
  const domesticForeignData = passengerStats
    ? [
        { name: 'Domestic', value: passengerStats.domesticPassengers },
        { name: 'Foreign', value: passengerStats.foreignPassengers },
      ]
    : []

  // Route traffic bar data
  const routeBarData = passengerStats
    ? passengerStats.routeBreakdown.slice(0, 6).map((r) => ({
        route: r.route.length > 20 ? r.route.slice(0, 20) + '...' : r.route,
        total: r.total,
        foreign: r.foreign,
      }))
    : []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">
        Government Dashboard
      </h1>

      {/* Stat Cards */}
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

      {/* Retribution Collection Chart */}
      {chartData && chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Retribution Collection (Last 30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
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
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value as number)]}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="collected"
                    stackId="1"
                    stroke="oklch(0.65 0.18 45)"
                    fill="oklch(0.65 0.18 45 / 0.3)"
                    name="Collected"
                  />
                  <Area
                    type="monotone"
                    dataKey="settled"
                    stackId="1"
                    stroke="oklch(0.6 0.2 160)"
                    fill="oklch(0.6 0.2 160 / 0.3)"
                    name="Settled"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Two charts side by side */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Nationality Pie Chart */}
        {nationalityPieData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Passengers by Nationality</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nationalityPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                      label={(props: any) =>
                        `${props.name} ${(props.percent * 100).toFixed(0)}%`
                      }
                      labelLine={false}
                    >
                      {nationalityPieData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value} passengers`]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Domestic vs Foreign Donut */}
        {domesticForeignData.some((d) => d.value > 0) && (
          <Card>
            <CardHeader>
              <CardTitle>Domestic vs Foreign</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={domesticForeignData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      <Cell fill="oklch(0.6 0.2 160)" />
                      <Cell fill="oklch(0.65 0.18 45)" />
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value} passengers`]}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex justify-center gap-8 text-sm">
                <div className="text-center">
                  <p className="text-2xl font-bold">{passengerStats?.domesticPassengers || 0}</p>
                  <p className="text-muted-foreground">Domestic</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{passengerStats?.foreignPassengers || 0}</p>
                  <p className="text-muted-foreground">Foreign</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Operator Revenue Comparison */}
      {operatorBarData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Operator</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={operatorBarData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis
                    className="text-xs"
                    tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value as number)]}
                  />
                  <Legend />
                  <Bar
                    dataKey="revenue"
                    fill="oklch(0.6 0.2 260)"
                    radius={[4, 4, 0, 0]}
                    name="Revenue"
                  />
                  <Bar
                    dataKey="retribution"
                    fill="oklch(0.65 0.18 45)"
                    radius={[4, 4, 0, 0]}
                    name="Retribution"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Route Traffic */}
      {routeBarData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Passenger Traffic by Route</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={routeBarData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" className="text-xs" />
                  <YAxis
                    type="category"
                    dataKey="route"
                    className="text-xs"
                    width={150}
                  />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="total"
                    fill="oklch(0.6 0.2 260)"
                    radius={[0, 4, 4, 0]}
                    name="Total Passengers"
                  />
                  <Bar
                    dataKey="foreign"
                    fill="oklch(0.65 0.18 45)"
                    radius={[0, 4, 4, 0]}
                    name="Foreign Passengers"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Retributions */}
      <Card id="government-notifications">
        <CardHeader>
          <CardTitle>Recent Retributions</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking</TableHead>
                <TableHead>Operator</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Pax</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.recentRetributions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground"
                  >
                    No retributions recorded yet
                  </TableCell>
                </TableRow>
              ) : (
                stats.recentRetributions.map((r) => (
                  <TableRow key={r._id}>
                    <TableCell className="font-mono text-sm">
                      {r.bookingReference}
                    </TableCell>
                    <TableCell>{r.operatorName}</TableCell>
                    <TableCell>
                      {r.routeOrigin} → {r.routeDestination}
                    </TableCell>
                    <TableCell>{r.passengerCount}</TableCell>
                    <TableCell>{formatCurrency(r.amount)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          r.status === 'settled' ? 'default' : 'secondary'
                        }
                      >
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(r.collectedAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
