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
import { Badge } from '@/components/ui/badge'
import { Building2 } from 'lucide-react'

export const Route = createFileRoute('/government/operators')({
  component: OperatorsPage,
})

function OperatorsPage() {
  const operators = useQuery(api.government.getOperatorCompliance)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (!operators) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  const totalRevenue = operators.reduce((sum, o) => sum + o.totalRevenue, 0)
  const totalRetribution = operators.reduce(
    (sum, o) => sum + o.retributionCollected,
    0,
  )
  const totalUnsettled = operators.reduce((sum, o) => sum + o.unsettled, 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Operator Overview</h1>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">
              Total Revenue (All Operators)
            </p>
            <p className="text-lg font-bold">{formatCurrency(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">
              Total Retribution Collected
            </p>
            <p className="text-lg font-bold">
              {formatCurrency(totalRetribution)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Unsettled Amount</p>
            <p className="text-lg font-bold text-orange-600">
              {formatCurrency(totalUnsettled)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Operators Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Operators ({operators.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Bookings</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Retribution</TableHead>
                <TableHead>Unsettled</TableHead>
                <TableHead>Settled</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {operators.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground"
                  >
                    No operators found
                  </TableCell>
                </TableRow>
              ) : (
                operators.map((op) => (
                  <>
                    <TableRow
                      key={op._id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() =>
                        setExpandedId(
                          expandedId === op._id ? null : op._id,
                        )
                      }
                    >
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
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {formatCurrency(op.settled)}
                      </TableCell>
                    </TableRow>
                    {expandedId === op._id && (
                      <TableRow key={`${op._id}-details`}>
                        <TableCell colSpan={7} className="bg-muted/30 p-4">
                          <div className="grid gap-3 text-sm sm:grid-cols-3">
                            <div>
                              <span className="text-muted-foreground">
                                Total Bookings:
                              </span>{' '}
                              {op.totalBookings}
                            </div>
                            <div>
                              <span className="text-muted-foreground">
                                Total Revenue:
                              </span>{' '}
                              {formatCurrency(op.totalRevenue)}
                            </div>
                            <div>
                              <span className="text-muted-foreground">
                                Retribution Rate:
                              </span>{' '}
                              {op.totalRevenue > 0
                                ? (
                                    (op.retributionCollected /
                                      op.totalRevenue) *
                                    100
                                  ).toFixed(1)
                                : 0}
                              %
                            </div>
                            <div>
                              <span className="text-muted-foreground">
                                Unsettled:
                              </span>{' '}
                              <span className={op.unsettled > 0 ? 'text-orange-600' : ''}>
                                {formatCurrency(op.unsettled)}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">
                                Settled:
                              </span>{' '}
                              {formatCurrency(op.settled)}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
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
