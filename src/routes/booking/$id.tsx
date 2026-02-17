import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import BookingQRCode from '@/components/BookingQRCode'
import BookingStatusBadge from '@/components/BookingStatusBadge'
import { formatCurrency } from '@/lib/booking'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Badge } from '@/components/ui/badge'
import {
  CheckCircle,
  Clock,
  MapPin,
  Ship,
  Home,
  AlertCircle,
  ChevronRight,
  Calendar,
  Users,
  Printer,
  CreditCard,
  ArrowLeft,
  Ticket,
  XCircle,
  Loader2,
  Repeat,
} from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/booking/$id')({
  component: BookingConfirmationPage,
})

function BookingConfirmationPage() {
  const { id } = Route.useParams()
  const [cancelling, setCancelling] = useState(false)

  const booking = useQuery(api.bookings.getByReference, {
    bookingReference: id,
  })
  const cancelBooking = useMutation(api.bookings.cancelBooking)

  async function handleCancel() {
    if (!booking) return
    setCancelling(true)
    try {
      await cancelBooking({ bookingId: booking._id })
      toast.success('Booking cancelled successfully')
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel booking')
    } finally {
      setCancelling(false)
    }
  }

  if (booking === undefined) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-muted" />
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-24 animate-pulse rounded-lg bg-muted" />
        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <div className="h-48 animate-pulse rounded-lg bg-muted" />
            <div className="h-40 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="lg:col-span-2">
            <div className="h-64 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>
      </div>
    )
  }

  if (booking === null) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-foreground">
          Booking not found
        </h2>
        <p className="mt-2 text-muted-foreground">
          Check your booking reference and try again.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    )
  }

  const linkedBooking = booking?.linkedBooking ?? null
  const isRoundTrip = !!linkedBooking

  const isPaid = booking.paymentStatus === 'paid'
  const isCancelled = booking.bookingStatus === 'cancelled'
  const isConfirmed = booking.bookingStatus === 'confirmed'
  const totalAmount = isRoundTrip
    ? booking.totalPrice + linkedBooking!.totalPrice
    : booking.totalPrice

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-foreground">Booking Confirmation</span>
        {isRoundTrip && (
          <Badge variant="secondary" className="ml-2 gap-1">
            <Repeat className="h-3 w-3" />
            Round-trip
          </Badge>
        )}
      </nav>

      {/* Progress Steps */}
      <div className="mb-8 flex items-center gap-3 text-sm">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
            <CheckCircle className="h-4 w-4" />
          </div>
          <span className="hidden text-muted-foreground sm:inline">
            Details
          </span>
        </div>
        <div className="h-px flex-1 bg-primary/30" />
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
            <CheckCircle className="h-4 w-4" />
          </div>
          <span className="hidden text-muted-foreground sm:inline">
            Payment
          </span>
        </div>
        <div className="h-px flex-1 bg-primary/30" />
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            3
          </div>
          <span className="font-medium text-foreground">Confirmation</span>
        </div>
      </div>

      {/* Status Banner */}
      {isCancelled ? (
        <div className="mb-8 flex items-start gap-4 rounded-xl border border-red-500/20 bg-red-500/10 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/20">
            <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">
              Booking Cancelled
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {booking.paymentStatus === 'refunded'
                ? 'This booking has been cancelled and a refund has been issued.'
                : 'This booking has been cancelled. No payment was charged.'}
            </p>
          </div>
        </div>
      ) : isPaid ? (
        <div className="mb-8 flex items-start gap-4 rounded-xl border border-green-500/20 bg-green-500/10 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500/20">
            <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">
              Booking Confirmed!
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Your e-ticket is ready. Show the QR code when boarding at the
              harbor.
            </p>
          </div>
        </div>
      ) : (
        <div className="mb-8 flex items-start gap-4 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow-500/20">
            <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">
              Payment Pending
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Complete your payment to confirm this booking.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-5">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-3">
          {/* Booking Reference & Status */}
          <Card>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs text-muted-foreground">
                  Booking Reference{isRoundTrip ? 's' : ''}
                </p>
                <p className="font-mono text-2xl font-bold tracking-wider text-foreground">
                  {booking.bookingReference}
                </p>
                {isRoundTrip && linkedBooking && (
                  <p className="font-mono text-sm text-muted-foreground">
                    {linkedBooking.bookingReference}
                  </p>
                )}
                <div className="mt-2">
                  <BookingStatusBadge
                    paymentStatus={booking.paymentStatus}
                    bookingStatus={booking.bookingStatus}
                  />
                </div>
              </div>
              <div className="hidden sm:block">
                <Ticket className="h-12 w-12 text-muted-foreground/20" />
              </div>
            </CardContent>
          </Card>

          {/* Trip Details */}
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-primary" />
                {isRoundTrip && <Badge variant="outline" className="text-xs">Outbound</Badge>}
                Trip Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {/* Route */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {booking.route?.origin} &rarr; {booking.route?.destination}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    ~{booking.route?.durationMinutes} min journey
                  </p>
                </div>
              </div>

              {/* Date & Time */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">
                    {new Date(
                      booking.departureDate + 'T00:00:00',
                    ).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {booking.schedule?.departureTime} &rarr;{' '}
                    {booking.schedule?.arrivalTime}
                  </div>
                </div>
              </div>

              {/* Operator */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Ship className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">
                    {booking.tenant?.companyName ?? 'Unknown'}
                  </p>
                  {booking.vessel && (
                    <p className="text-sm text-muted-foreground">
                      {booking.vessel.name}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Return Trip Details */}
          {isRoundTrip && linkedBooking && (
            <Card className="overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MapPin className="h-5 w-5 text-primary" />
                  <Badge variant="outline" className="text-xs">Return</Badge>
                  Trip Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      {linkedBooking.route?.origin} &rarr; {linkedBooking.route?.destination}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      ~{linkedBooking.route?.durationMinutes} min journey
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      {new Date(
                        linkedBooking.departureDate + 'T00:00:00',
                      ).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {linkedBooking.schedule?.departureTime} &rarr;{' '}
                      {linkedBooking.schedule?.arrivalTime}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Ship className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      {linkedBooking.tenant?.companyName ?? 'Unknown'}
                    </p>
                    {linkedBooking.vessel && (
                      <p className="text-sm text-muted-foreground">
                        {linkedBooking.vessel.name}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Passengers */}
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="h-5 w-5 text-primary" />
                Passengers ({booking.passengers.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {booking.passengers.map((p, i) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {p.nationality} &middot;{' '}
                        <span className="font-mono text-xs">{p.idNumber}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Price Breakdown */}
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <CreditCard className="h-5 w-5 text-primary" />
                Price Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 p-5 text-sm">
              {isRoundTrip && (
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Outbound</p>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Base fare ({booking.passengers.length}&times;)
                </span>
                <span className="font-medium text-foreground">
                  {formatCurrency(booking.basePrice)}
                </span>
              </div>
              {booking.retributionFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Retribution fee
                  </span>
                  <span className="font-medium text-foreground">
                    {formatCurrency(booking.retributionFee)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium text-foreground">
                  {formatCurrency(booking.totalPrice)}
                </span>
              </div>

              {isRoundTrip && linkedBooking && (
                <>
                  <Separator />
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Return</p>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Base fare ({linkedBooking.passengers.length}&times;)
                    </span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(linkedBooking.basePrice)}
                    </span>
                  </div>
                  {linkedBooking.retributionFee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Retribution fee
                      </span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(linkedBooking.retributionFee)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(linkedBooking.totalPrice)}
                    </span>
                  </div>
                </>
              )}

              <Separator />
              <div className="flex justify-between text-base font-bold">
                <span className="text-foreground">
                  {isRoundTrip ? 'Round-trip Total' : 'Total'}
                </span>
                <span className={isCancelled ? 'text-muted-foreground line-through' : 'text-primary'}>
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: QR Code & Actions */}
        <div className="space-y-6 lg:col-span-2 lg:sticky lg:top-24 lg:self-start">
          {/* QR Code */}
          {isPaid && !isCancelled && (
            <Card className="overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="text-center text-lg">
                  {isRoundTrip ? 'E-Tickets' : 'E-Ticket'}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4 p-6">
                {isRoundTrip && (
                  <p className="text-xs font-medium text-muted-foreground">Outbound</p>
                )}
                <BookingQRCode data={booking.qrCode} size={isRoundTrip ? 150 : 180} />
                {isRoundTrip && linkedBooking && (
                  <>
                    <Separator />
                    <p className="text-xs font-medium text-muted-foreground">Return</p>
                    <BookingQRCode data={linkedBooking.qrCode} size={150} />
                  </>
                )}
                <p className="text-center text-xs text-muted-foreground">
                  Present {isRoundTrip ? 'these QR codes' : 'this QR code'} at the harbor for boarding
                </p>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3">
            {isPaid && !isCancelled && (
              <Button size="lg" className="w-full" onClick={() => window.print()}>
                <Printer className="mr-2 h-4 w-4" />
                Print Ticket
              </Button>
            )}
            {!isPaid && isConfirmed && (
              <Button size="lg" className="w-full" asChild>
                <Link
                  to="/booking/checkout/$id"
                  params={{ id: booking._id }}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Complete Payment
                </Link>
              </Button>
            )}

            {/* Cancel Booking */}
            {isConfirmed && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Cancel Booking
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                    <AlertDialogDescription>
                      {isPaid
                        ? 'This booking will be cancelled and a refund will be issued. This action cannot be undone.'
                        : 'This booking will be cancelled. This action cannot be undone.'}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={cancelling}>
                      Keep Booking
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {cancelling ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Cancelling...
                        </>
                      ) : (
                        'Yes, Cancel Booking'
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}

            <Button variant="outline" size="lg" className="w-full" asChild>
              <Link to="/">
                <Home className="mr-2 h-4 w-4" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
