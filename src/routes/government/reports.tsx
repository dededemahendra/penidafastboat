import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  FileText,
  Download,
  Printer,
  Calendar,
  Receipt,
  Users,
  Building2,
} from 'lucide-react'

export const Route = createFileRoute('/government/reports')({
  component: ReportsPage,
})

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function daysAgoStr(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function ReportsPage() {
  const [startDate, setStartDate] = useState(daysAgoStr(30))
  const [endDate, setEndDate] = useState(todayStr())

  const operatorData = useQuery(api.government.getOperatorCompliance)
  const passengerStats = useQuery(api.government.getPassengerStats, {
    dateFrom: startDate || undefined,
    dateTo: endDate || undefined,
  })
  const retributions = useQuery(api.government.getRetributions, {
    dateFrom: startDate ? new Date(startDate).getTime() : undefined,
    dateTo: endDate ? new Date(endDate + 'T23:59:59').getTime() : undefined,
  })

  const totalRetribution =
    operatorData?.reduce((sum, o) => sum + o.retributionCollected, 0) || 0
  const totalUnsettled =
    operatorData?.reduce((sum, o) => sum + o.unsettled, 0) || 0
  const totalSettled =
    operatorData?.reduce((sum, o) => sum + o.settled, 0) || 0

  function exportCSV() {
    if (!retributions || retributions.length === 0) return

    const headers = [
      'Booking Reference',
      'Operator',
      'Route Origin',
      'Route Destination',
      'Foreign Passengers',
      'Amount (IDR)',
      'Status',
      'Collected Date',
      'Settled Date',
    ]

    const rows = retributions.map((r) => [
      r.bookingReference,
      r.operatorName,
      r.routeOrigin,
      r.routeDestination,
      r.passengerCount,
      r.amount,
      r.status,
      new Date(r.collectedAt).toLocaleDateString(),
      r.settledAt ? new Date(r.settledAt).toLocaleDateString() : '',
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map((row) =>
        row
          .map((cell) => {
            const str = String(cell)
            return str.includes(',') || str.includes('"')
              ? `"${str.replace(/"/g, '""')}"`
              : str
          })
          .join(','),
      ),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `retribution-report-${startDate}-to-${endDate}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function handlePrint() {
    window.print()
  }

  if (!operatorData) {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <div className="h-5 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  return (
    <>
      {/* Print-only styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-report, #print-report * { visibility: visible; }
          #print-report { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; }
          .no-print { display: none !important; }
          table { border-collapse: collapse; width: 100%; font-size: 11px; }
          th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
          th { background: #f5f5f5; font-weight: 600; }
        }
      `}</style>

      <div className="space-y-4" id="print-report">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">
              Reports & Export
            </h1>
            <p className="text-sm text-muted-foreground">
              Generate and export retribution reports
            </p>
          </div>
          <div className="no-print flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={exportCSV}
              disabled={!retributions || retributions.length === 0}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="mr-1.5 h-4 w-4" />
              Print
            </Button>
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="no-print flex flex-wrap items-end gap-3">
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

        {/* Print header (only visible when printing) */}
        <div className="hidden print:block">
          <h2 className="text-lg font-bold">
            Retribution Report: {startDate} to {endDate}
          </h2>
          <p className="text-sm text-muted-foreground">
            Generated on {new Date().toLocaleDateString()}
          </p>
          <Separator className="my-2" />
        </div>

        {/* Summary Cards */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Receipt className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Total Retribution
                </p>
                <p className="text-lg font-bold">
                  {formatCurrency(totalRetribution)}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500/10">
                <Receipt className="h-4 w-4 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Unsettled</p>
                <p className="text-lg font-bold text-orange-600">
                  {formatCurrency(totalUnsettled)}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-500/10">
                <Receipt className="h-4 w-4 text-green-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Settled</p>
                <p className="text-lg font-bold text-green-600">
                  {formatCurrency(totalSettled)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Passenger Summary */}
        {passengerStats && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Users className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Total Passengers
                  </p>
                  <p className="text-lg font-bold">
                    {passengerStats.totalPassengers}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500/10">
                  <Users className="h-4 w-4 text-orange-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Foreign Passengers
                  </p>
                  <p className="text-lg font-bold">
                    {passengerStats.foreignPassengers}
                  </p>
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
                  <p className="text-lg font-bold">
                    {passengerStats.domesticPassengers}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Operator Summary */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Building2 className="h-4 w-4 text-primary" />
              Retribution by Operator
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operator</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Bookings</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Retribution</TableHead>
                  <TableHead>Unsettled</TableHead>
                  <TableHead>Settled</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {operatorData.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center text-muted-foreground"
                    >
                      No operator data
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {operatorData.map((op) => (
                      <TableRow key={op._id}>
                        <TableCell className="font-medium">
                          {op.companyName}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={op.isActive ? 'default' : 'secondary'}
                          >
                            {op.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>{op.totalBookings}</TableCell>
                        <TableCell>{formatCurrency(op.totalRevenue)}</TableCell>
                        <TableCell>
                          {formatCurrency(op.retributionCollected)}
                        </TableCell>
                        <TableCell>
                          {op.unsettled > 0 ? (
                            <span className="font-medium text-orange-600">
                              {formatCurrency(op.unsettled)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>{formatCurrency(op.settled)}</TableCell>
                      </TableRow>
                    ))}
                    {/* Totals row */}
                    <TableRow className="bg-muted/20 font-semibold">
                      <TableCell colSpan={2}>Total</TableCell>
                      <TableCell>
                        {operatorData.reduce(
                          (sum, o) => sum + o.totalBookings,
                          0,
                        )}
                      </TableCell>
                      <TableCell>
                        {formatCurrency(
                          operatorData.reduce(
                            (sum, o) => sum + o.totalRevenue,
                            0,
                          ),
                        )}
                      </TableCell>
                      <TableCell>
                        {formatCurrency(totalRetribution)}
                      </TableCell>
                      <TableCell className="text-orange-600">
                        {formatCurrency(totalUnsettled)}
                      </TableCell>
                      <TableCell>{formatCurrency(totalSettled)}</TableCell>
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Retributions */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 px-4 py-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="h-4 w-4 text-primary" />
              Retribution Details ({retributions?.length || 0} records)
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
                {!retributions || retributions.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center text-muted-foreground"
                    >
                      No retributions for this period
                    </TableCell>
                  </TableRow>
                ) : (
                  retributions.map((r) => (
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
    </>
  )
}
