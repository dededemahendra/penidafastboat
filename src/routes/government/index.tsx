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
import {
  Receipt,
  Clock,
  Users,
  Building2,
  TrendingUp,
  Globe,
  BarChart3,
  MapPin,
  PieChart as PieChartIcon,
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
      <div className="space-y-4">
        <div className="space-y-1">
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <div className="h-5 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-lg bg-muted" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-lg bg-muted" />
          <div className="h-72 animate-pulse rounded-lg bg-muted" />
        </div>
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

  const nationalityPieData = passengerStats
    ? passengerStats.nationalityBreakdown.slice(0, 8).map((n) => ({
        name: n.nationality,
        value: n.count,
      }))
    : []

  const operatorBarData = operatorData
    ? operatorData.map((op) => ({
        name:
          op.companyName.length > 15
            ? op.companyName.slice(0, 15) + '...'
            : op.companyName,
        revenue: op.totalRevenue,
        retribution: op.retributionCollected,
        unsettled: op.unsettled,
      }))
    : []

  const domesticForeignData = passengerStats
    ? [
        { name: 'Domestic', value: passengerStats.domesticPassengers },
        { name: 'Foreign', value: passengerStats.foreignPassengers },
      ]
    : []

  const routeBarData = passengerStats
    ? passengerStats.routeBreakdown.slice(0, 6).map((r) => ({
        route: r.route.length > 20 ? r.route.slice(0, 20) + '...' : r.route,
        total: r.total,
        foreign: r.foreign,
      }))
    : []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          Government Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Retribution collection overview and analytics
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

      {/* Retribution Collection Chart */}
      {chartData && chartData.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <TrendingUp className="h-4 w-4 text-primary" />
              Retribution Collection (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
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
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value as number)]}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area
                    type="monotone"
                    dataKey="collected"
                    stackId="1"
                    stroke="oklch(0.65 0.18 45)"
                    fill="oklch(0.65 0.18 45 / 0.3)"
                    strokeWidth={2}
                    name="Collected"
                  />
                  <Area
                    type="monotone"
                    dataKey="settled"
                    stackId="1"
                    stroke="oklch(0.6 0.2 160)"
                    fill="oklch(0.6 0.2 160 / 0.3)"
                    strokeWidth={2}
                    name="Settled"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Two charts side by side */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Nationality Pie Chart */}
        {nationalityPieData.length > 0 && (
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Globe className="h-4 w-4 text-primary" />
                Passengers by Nationality
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nationalityPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={2}
                      dataKey="value"
                      label={(props: any) =>
                        `${props.name} ${(props.percent * 100).toFixed(0)}%`
                      }
                      labelLine={false}
                      style={{ fontSize: 10 }}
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
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 px-4 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <PieChartIcon className="h-4 w-4 text-primary" />
                Domestic vs Foreign
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={domesticForeignData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      <Cell fill="oklch(0.6 0.2 160)" />
                      <Cell fill="oklch(0.65 0.18 45)" />
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value} passengers`]}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-1 flex justify-center gap-8 text-sm">
                <div className="text-center">
                  <p className="text-xl font-bold">
                    {passengerStats?.domesticPassengers || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Domestic</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold">
                    {passengerStats?.foreignPassengers || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Foreign</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Operator Revenue Comparison */}
      {operatorBarData.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="h-4 w-4 text-primary" />
              Revenue by Operator
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={operatorBarData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis dataKey="name" className="text-xs" tick={{ fontSize: 11 }} />
                  <YAxis
                    className="text-xs"
                    tick={{ fontSize: 11 }}
                    width={45}
                    tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value as number)]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="revenue"
                    fill="oklch(0.6 0.2 260)"
                    radius={[3, 3, 0, 0]}
                    name="Revenue"
                  />
                  <Bar
                    dataKey="retribution"
                    fill="oklch(0.65 0.18 45)"
                    radius={[3, 3, 0, 0]}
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
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <MapPin className="h-4 w-4 text-primary" />
              Passenger Traffic by Route
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={routeBarData} layout="vertical">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis type="number" className="text-xs" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="route"
                    className="text-xs"
                    tick={{ fontSize: 11 }}
                    width={130}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="total"
                    fill="oklch(0.6 0.2 260)"
                    radius={[0, 3, 3, 0]}
                    name="Total Passengers"
                  />
                  <Bar
                    dataKey="foreign"
                    fill="oklch(0.65 0.18 45)"
                    radius={[0, 3, 3, 0]}
                    name="Foreign Passengers"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Retributions */}
      <Card className="overflow-hidden" id="government-notifications">
        <CardHeader className="bg-muted/30 px-4 py-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Receipt className="h-4 w-4 text-primary" />
            Recent Retributions
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="overflow-x-auto">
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
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
