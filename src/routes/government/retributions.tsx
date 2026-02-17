import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Receipt, CheckCircle } from 'lucide-react'
import type { Id } from '../../../convex/_generated/dataModel'

export const Route = createFileRoute('/government/retributions')({
  component: RetributionsPage,
})

function RetributionsPage() {
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const retributions = useQuery(api.government.getRetributions, {
    status: statusFilter && statusFilter !== 'all' ? statusFilter : undefined,
    dateFrom: dateFrom ? new Date(dateFrom).getTime() : undefined,
    dateTo: dateTo ? new Date(dateTo + 'T23:59:59').getTime() : undefined,
  })

  const settleOne = useMutation(api.government.settleRetribution)
  const settleAll = useMutation(api.government.batchSettleRetributions)

  const [settling, setSettling] = useState<string | null>(null)
  const [batchSettling, setBatchSettling] = useState(false)

  async function handleSettle(id: string) {
    setSettling(id)
    try {
      await settleOne({ retributionId: id as Id<'retributions'> })
    } finally {
      setSettling(null)
    }
  }

  async function handleSettleAll() {
    setBatchSettling(true)
    try {
      await settleAll({
        beforeDate: dateTo
          ? new Date(dateTo + 'T23:59:59').getTime()
          : undefined,
      })
    } finally {
      setBatchSettling(false)
    }
  }

  const totalAmount = retributions?.reduce((sum, r) => sum + r.amount, 0) || 0
  const collectedAmount =
    retributions
      ?.filter((r) => r.status === 'collected')
      .reduce((sum, r) => sum + r.amount, 0) || 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">
          Retribution Management
        </h1>
        {collectedAmount > 0 && (
          <Button onClick={handleSettleAll} disabled={batchSettling}>
            <CheckCircle className="mr-2 h-4 w-4" />
            {batchSettling ? 'Settling...' : `Settle All (${formatCurrency(collectedAmount)})`}
          </Button>
        )}
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Shown</p>
            <p className="text-lg font-bold">{formatCurrency(totalAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Pending Settlement</p>
            <p className="text-lg font-bold text-orange-600">
              {formatCurrency(collectedAmount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Records</p>
            <p className="text-lg font-bold">{retributions?.length || 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-[140px]">
          <label className="mb-1 block text-xs text-muted-foreground">
            Status
          </label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="collected">Collected</SelectItem>
              <SelectItem value="settled">Settled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-[150px]">
          <label className="mb-1 block text-xs text-muted-foreground">
            From Date
          </label>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div className="w-[150px]">
          <label className="mb-1 block text-xs text-muted-foreground">
            To Date
          </label>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Retributions
          </CardTitle>
        </CardHeader>
        <CardContent>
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
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!retributions || retributions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center text-muted-foreground"
                  >
                    No retributions found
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
                    <TableCell>
                      {r.status === 'collected' && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={settling === r._id}
                          onClick={() => handleSettle(r._id)}
                        >
                          {settling === r._id ? 'Settling...' : 'Settle'}
                        </Button>
                      )}
                      {r.status === 'settled' && (
                        <span className="text-xs text-muted-foreground">
                          {r.settledAt
                            ? new Date(r.settledAt).toLocaleDateString()
                            : 'Settled'}
                        </span>
                      )}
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
