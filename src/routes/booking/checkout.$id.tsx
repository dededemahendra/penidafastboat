import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { useState } from 'react'
import {
  CreditCard,
  CheckCircle,
  ChevronRight,
  Info,
  Shield,
  Lock,
  Wallet,
  Building,
  Smartphone,
  ArrowLeft,
  Clock,
} from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { formatCurrency } from '@/lib/booking'
import TripSummary from '@/components/TripSummary'
import BookingStatusBadge from '@/components/BookingStatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

export const Route = createFileRoute('/booking/checkout/$id')({
  component: CheckoutPage,
})

function CheckoutPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const booking = useQuery(api.bookings.getById, {
    bookingId: id as Id<'bookings'>,
  })
  const simulatePayment = useMutation(api.payments.simulatePayment)

  // Redirect to confirmation if already paid
  if (booking?.paymentStatus === 'paid') {
    navigate({
      to: '/booking/$id',
      params: { id: booking.bookingReference },
    })
    return null
  }

  async function handlePay() {
    setError(null)
    setPaying(true)

    try {
      const result = await simulatePayment({
        bookingId: id as Id<'bookings'>,
      })
      navigate({
        to: '/booking/$id',
        params: { id: result.bookingReference },
      })
    } catch (err: any) {
      setError(err.message || 'Payment failed')
    } finally {
      setPaying(false)
    }
  }

  if (booking === undefined) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-muted" />
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            <div className="h-64 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-80 animate-pulse rounded-lg bg-muted lg:col-span-2" />
        </div>
      </div>
    )
  }

  if (booking === null) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-foreground">
          Booking not found
        </h2>
        <p className="mt-2 text-muted-foreground">
          This booking may have expired or been removed.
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium">Checkout</span>
      </nav>

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          Checkout
        </h1>
        <p className="mt-1 text-muted-foreground">
          Complete your payment for booking{' '}
          <span className="font-mono font-semibold text-foreground">
            {booking.bookingReference}
          </span>
        </p>
      </div>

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
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            2
          </div>
          <span className="font-medium text-foreground">Payment</span>
        </div>
        <div className="h-px flex-1 bg-border" />
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
            3
          </div>
          <span className="hidden text-muted-foreground sm:inline">
            Confirmation
          </span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Payment */}
        <div className="space-y-6 lg:col-span-3">
          {/* Booking info card */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Booking Reference
                  </p>
                  <p className="font-mono text-lg font-bold text-foreground">
                    {booking.bookingReference}
                  </p>
                </div>
                <BookingStatusBadge
                  paymentStatus={booking.paymentStatus}
                  bookingStatus={booking.bookingStatus}
                />
              </div>
            </CardContent>
          </Card>

          {/* Payment methods */}
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <CreditCard className="h-5 w-5 text-primary" />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {/* Simulated payment methods preview */}
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-muted/20 p-3 text-center">
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    Credit Card
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-muted/20 p-3 text-center">
                  <Building className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    Bank Transfer
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-muted/20 p-3 text-center">
                  <Smartphone className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    E-Wallet
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-4 text-sm text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium text-foreground">
                    Midtrans integration coming soon
                  </p>
                  <p className="mt-0.5">
                    Payment gateway is being configured. Use the button below to
                    simulate a successful payment for testing.
                  </p>
                </div>
              </div>

              <Separator />

              {/* Amount to pay */}
              <div className="flex items-center justify-between rounded-lg bg-muted/30 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Amount to pay
                  </span>
                </div>
                <span className="text-xl font-bold text-primary">
                  {formatCurrency(booking.totalPrice)}
                </span>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <Button
                size="lg"
                className="w-full text-base"
                onClick={handlePay}
                disabled={paying}
              >
                {paying ? (
                  <span className="flex items-center gap-2">
                    <Clock className="h-4 w-4 animate-spin" />
                    Processing payment...
                  </span>
                ) : (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Pay {formatCurrency(booking.totalPrice)}
                  </>
                )}
              </Button>

              {/* Security trust bar */}
              <div className="flex items-center justify-center gap-4 pt-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Shield className="h-3 w-3" />
                  Secure payment
                </span>
                <span className="flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  256-bit encryption
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Summary */}
        <div className="lg:col-span-2 lg:sticky lg:top-24 lg:self-start">
          <TripSummary
            route={booking.route}
            tenant={booking.tenant}
            vessel={booking.vessel}
            departureTime={booking.schedule?.departureTime ?? ''}
            arrivalTime={booking.schedule?.arrivalTime ?? ''}
            date={booking.departureDate}
            passengerCount={booking.passengers.length}
            basePrice={booking.basePrice}
            retributionFee={booking.retributionFee}
            totalPrice={booking.totalPrice}
          />
        </div>
      </div>
    </div>
  )
}
