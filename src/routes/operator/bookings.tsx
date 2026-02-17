import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import {
  Ticket,
  X,
  Search,
  Calendar,
  CreditCard,
  Filter,
  Users,
  MapPin,
  Clock,
  DollarSign,
  Loader2,
  XCircle,
} from 'lucide-react'

export const Route = createFileRoute('/operator/bookings')({
  component: BookingsPage,
})

function BookingsPage() {
  const { tenantId } = useOperatorAuth()
  const [searchRef, setSearchRef] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [bookingFilter, setBookingFilter] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const cancelBooking = useMutation(api.bookings.cancelBooking)

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId)
    try {
      await cancelBooking({ bookingId: bookingId as any })
      toast.success('Booking cancelled successfully')
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel booking')
    } finally {
      setCancellingId(null)
    }
  }

  const bookings = useQuery(
    api.bookings.listByTenant,
    tenantId
      ? {
          tenantId,
          searchRef: searchRef || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          paymentStatus: paymentFilter && paymentFilter !== 'all' ? paymentFilter : undefined,
          bookingStatus: bookingFilter && bookingFilter !== 'all' ? bookingFilter : undefined,
        }
      : 'skip',
  )

  function clearFilters() {
    setSearchRef('')
    setDateFrom('')
    setDateTo('')
    setPaymentFilter('')
    setBookingFilter('')
  }

  const hasFilters = searchRef || dateFrom || dateTo || paymentFilter || bookingFilter

  if (!tenantId) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="h-8 w-32 animate-pulse rounded bg-muted" />
          <div className="h-5 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-24 animate-pulse rounded-lg bg-muted" />
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Bookings</h1>
        <p className="mt-1 text-muted-foreground">
          View and manage all passenger bookings
        </p>
      </div>

      {/* Filters */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4 text-primary" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1">
              <Label className="mb-1.5 flex items-center gap-1.5 text-xs">
                <Search className="h-3 w-3 text-muted-foreground" />
                Search Reference
              </Label>
              <Input
                placeholder="FB-..."
                value={searchRef}
                onChange={(e) => setSearchRef(e.target.value)}
                className="font-mono uppercase"
              />
            </div>
            <div className="w-[150px]">
              <Label className="mb-1.5 flex items-center gap-1.5 text-xs">
                <Calendar className="h-3 w-3 text-muted-foreground" />
                From Date
              </Label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="w-[150px]">
              <Label className="mb-1.5 flex items-center gap-1.5 text-xs">
                <Calendar className="h-3 w-3 text-muted-foreground" />
                To Date
              </Label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
            <div className="w-[140px]">
              <Label className="mb-1.5 flex items-center gap-1.5 text-xs">
                <CreditCard className="h-3 w-3 text-muted-foreground" />
                Payment
              </Label>
              <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-[140px]">
              <Label className="mb-1.5 flex items-center gap-1.5 text-xs">
                <Ticket className="h-3 w-3 text-muted-foreground" />
                Status
              </Label>
              <Select value={bookingFilter} onValueChange={setBookingFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="mr-1 h-3 w-3" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Ticket className="h-5 w-5 text-primary" />
            Bookings ({bookings?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Pax</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Check-in</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!bookings || bookings.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-12 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Ticket className="h-8 w-8" />
                      <p>No bookings found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                bookings.map((booking) => (
                  <>
                    <TableRow
                      key={booking._id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() =>
                        setExpandedId(
                          expandedId === booking._id ? null : booking._id,
                        )
                      }
                    >
                      <TableCell className="font-mono text-sm">
                        {booking.bookingReference}
                      </TableCell>
                      <TableCell>
                        {booking.route
                          ? `${booking.route.origin} → ${booking.route.destination}`
                          : '—'}
                      </TableCell>
                      <TableCell>{booking.departureDate}</TableCell>
                      <TableCell>
                        {booking.schedule?.departureTime || '—'}
                      </TableCell>
                      <TableCell>{booking.passengers.length}</TableCell>
                      <TableCell>
                        {formatCurrency(booking.totalPrice)}
                      </TableCell>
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
                      <TableCell>
                        <Badge
                          variant={booking.isCheckedIn ? 'default' : 'outline'}
                        >
                          {booking.isCheckedIn ? 'Yes' : 'No'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                    {expandedId === booking._id && (
                      <TableRow key={`${booking._id}-details`}>
                        <TableCell colSpan={8} className="bg-muted/20 p-5">
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                                <div>
                                  <p className="text-xs text-muted-foreground">Base Price</p>
                                  <p className="font-medium">{formatCurrency(booking.basePrice)}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                                <div>
                                  <p className="text-xs text-muted-foreground">Retribution</p>
                                  <p className="font-medium">{formatCurrency(booking.retributionFee)}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Ticket className="h-3.5 w-3.5 text-muted-foreground" />
                                <div>
                                  <p className="text-xs text-muted-foreground">Booking Status</p>
                                  <p className="font-medium">
                                    {booking.bookingStatus.charAt(0).toUpperCase() +
                                      booking.bookingStatus.slice(1)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                <div>
                                  <p className="text-xs text-muted-foreground">Created</p>
                                  <p className="font-medium">
                                    {new Date(booking.createdAt).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <Separator />
                            <div>
                              <p className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                                <Users className="h-3.5 w-3.5 text-muted-foreground" />
                                Passengers ({booking.passengers.length})
                              </p>
                              <div className="grid gap-2 sm:grid-cols-2">
                                {booking.passengers.map((p, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center gap-3 rounded-lg border border-border p-3"
                                  >
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                      {i + 1}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="font-medium">{p.name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {p.nationality} &middot; {p.email}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            {booking.bookingStatus === 'confirmed' &&
                              !booking.isCheckedIn && (
                                <>
                                  <Separator />
                                  <div className="flex justify-end">
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button
                                          variant="destructive"
                                          size="sm"
                                          disabled={cancellingId === booking._id}
                                        >
                                          {cancellingId === booking._id ? (
                                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                          ) : (
                                            <XCircle className="mr-1.5 h-3.5 w-3.5" />
                                          )}
                                          Cancel Booking
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>
                                            Cancel Booking?
                                          </AlertDialogTitle>
                                          <AlertDialogDescription>
                                            This will cancel booking{' '}
                                            <span className="font-mono font-semibold">
                                              {booking.bookingReference}
                                            </span>
                                            .
                                            {booking.paymentStatus === 'paid'
                                              ? ' The payment will be marked as refunded.'
                                              : ' This action cannot be undone.'}
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>
                                            Keep Booking
                                          </AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() =>
                                              handleCancel(booking._id)
                                            }
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                          >
                                            Yes, Cancel
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </div>
                                </>
                              )}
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
