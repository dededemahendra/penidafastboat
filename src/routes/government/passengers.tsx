import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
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
import { Users, Globe, MapPin, Calendar } from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

export const Route = createFileRoute('/government/passengers')({
  component: PassengersPage,
})

function PassengersPage() {
  const defaultEnd = new Date().toISOString().split('T')[0]
  const defaultStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0]

  const [startDate, setStartDate] = useState(defaultStart)
  const [endDate, setEndDate] = useState(defaultEnd)

  const stats = useQuery(api.government.getPassengerStats, {
    dateFrom: startDate || undefined,
    dateTo: endDate || undefined,
  })

  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <div className="h-7 w-48 animate-pulse rounded bg-muted" />
          <div className="h-5 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          Passenger Statistics
        </h1>
        <p className="text-sm text-muted-foreground">
          Foreign and domestic passenger analytics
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
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Passengers</p>
              <p className="text-lg font-bold">{stats.totalPassengers}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500/10">
              <Globe className="h-4 w-4 text-orange-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Foreign Passengers
              </p>
              <p className="text-lg font-bold">{stats.foreignPassengers}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-500/10">
              <Users className="h-4 w-4 text-green-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Domestic Passengers
              </p>
              <p className="text-lg font-bold">{stats.domesticPassengers}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Nationality Chart */}
      {stats.nationalityBreakdown.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Globe className="h-4 w-4 text-primary" />
              Passengers by Nationality
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.nationalityBreakdown.slice(0, 10)}
                  layout="vertical"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis type="number" className="text-xs" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="nationality"
                    className="text-xs"
                    tick={{ fontSize: 11 }}
                    width={120}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    fill="oklch(0.6 0.2 260)"
                    radius={[0, 4, 4, 0]}
                    name="Passengers"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Nationality Table */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 px-4 py-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Globe className="h-4 w-4 text-primary" />
            Nationality Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nationality</TableHead>
                <TableHead>Count</TableHead>
                <TableHead>Percentage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.nationalityBreakdown.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="text-center text-muted-foreground"
                  >
                    No passenger data yet
                  </TableCell>
                </TableRow>
              ) : (
                stats.nationalityBreakdown.map((row) => (
                  <TableRow key={row.nationality}>
                    <TableCell className="font-medium">
                      {row.nationality}
                    </TableCell>
                    <TableCell>{row.count}</TableCell>
                    <TableCell>
                      {stats.totalPassengers > 0
                        ? ((row.count / stats.totalPassengers) * 100).toFixed(1)
                        : 0}
                      %
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>

      {/* Route Breakdown */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 px-4 py-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-primary" />
            Passengers by Route
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Route</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Foreign</TableHead>
                <TableHead>Domestic</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.routeBreakdown.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center text-muted-foreground"
                  >
                    No route data yet
                  </TableCell>
                </TableRow>
              ) : (
                stats.routeBreakdown.map((row) => (
                  <TableRow key={row.route}>
                    <TableCell className="font-medium">{row.route}</TableCell>
                    <TableCell>{row.total}</TableCell>
                    <TableCell>{row.foreign}</TableCell>
                    <TableCell>{row.total - row.foreign}</TableCell>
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
