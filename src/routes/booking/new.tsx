import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from 'convex/react'
import { useState } from 'react'
import { z } from 'zod'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Info,
  LogIn,
  Repeat,
  Shield,
  UserCircle,
} from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { authClient } from '@/lib/auth-client'
import { bookingFormSchema, type BookingFormValues } from '@/lib/validators'
import { calculatePricing, generateGuestId } from '@/lib/booking'
import { INDONESIAN_NATIONALITY } from '@/lib/constants'
import PassengerForm from '@/components/PassengerForm'
import TripSummary from '@/components/TripSummary'
import { Form } from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

const searchParamsSchema = z.object({
  scheduleId: z.string(),
  date: z.string(),
  passengers: z.coerce.number(),
  returnScheduleId: z.string().optional(),
  returnDate: z.string().optional(),
})

export const Route = createFileRoute('/booking/new')({
  validateSearch: (search) => searchParamsSchema.parse(search),
  component: BookingNewPage,
})

function BookingNewPage() {
  const { scheduleId, date, passengers, returnScheduleId, returnDate } = Route.useSearch()
  const navigate = useNavigate()
  const { data: session } = authClient.useSession()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isRoundTrip = !!returnScheduleId && !!returnDate

  const schedule = useQuery(api.schedules.getById, {
    scheduleId: scheduleId as Id<'schedules'>,
  })
  const returnSchedule = useQuery(
    api.schedules.getById,
    isRoundTrip
      ? { scheduleId: returnScheduleId as Id<'schedules'> }
      : 'skip',
  )

  const createBooking = useMutation(api.bookings.create)
  const createRoundTrip = useMutation(api.bookings.createRoundTrip)

  // Build default passenger array
  const defaultPassengers = Array.from({ length: passengers }, (_, i) => ({
    name: i === 0 && session?.user?.name ? session.user.name : '',
    nationality:
      i === 0 && (session?.user as any)?.nationality
        ? (session?.user as any).nationality
        : '',
    idNumber: '',
    email: i === 0 && session?.user?.email ? session.user.email : '',
    phone: '',
  }))

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema) as any,
    defaultValues: {
      passengers: defaultPassengers,
    },
  })

  // Watch passenger nationalities for live pricing
  const watchedPassengers = form.watch('passengers')
  const outboundPricing = schedule
    ? calculatePricing(
        schedule.basePrice,
        watchedPassengers.map((p) => ({
          nationality: p.nationality || INDONESIAN_NATIONALITY,
        })),
      )
    : null

  const returnPricing = returnSchedule
    ? calculatePricing(
        returnSchedule.basePrice,
        watchedPassengers.map((p) => ({
          nationality: p.nationality || INDONESIAN_NATIONALITY,
        })),
      )
    : null

  const combinedTotal = (outboundPricing?.totalPrice ?? 0) + (returnPricing?.totalPrice ?? 0)

  async function onSubmit(values: BookingFormValues) {
    setError(null)
    setSubmitting(true)

    try {
      const userId = session?.user?.id ?? generateGuestId()

      if (isRoundTrip) {
        const result = await createRoundTrip({
          outboundScheduleId: scheduleId as Id<'schedules'>,
          returnScheduleId: returnScheduleId as Id<'schedules'>,
          outboundDate: date,
          returnDate: returnDate!,
          passengers: values.passengers,
          userId,
        })

        navigate({
          to: '/booking/checkout/$id',
          params: { id: result.outboundBookingId },
        })
      } else {
        const result = await createBooking({
          scheduleId: scheduleId as Id<'schedules'>,
          departureDate: date,
          passengers: values.passengers,
          userId,
        })

        navigate({
          to: '/booking/checkout/$id',
          params: { id: result.bookingId },
        })
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create booking')
    } finally {
      setSubmitting(false)
    }
  }

  if (schedule === undefined || (isRoundTrip && returnSchedule === undefined)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-muted" />
          <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-6 lg:gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="h-64 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-80 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    )
  }

  if (schedule === null || (isRoundTrip && returnSchedule === null)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-foreground">
          Schedule not found
        </h2>
        <p className="mt-2 text-muted-foreground">
          This schedule may no longer be available.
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
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          to="/search"
          search={{
            origin: schedule.route?.origin ?? '',
            destination: schedule.route?.destination ?? '',
            date,
            passengers,
            ...(isRoundTrip ? { tripType: 'round-trip' as const, returnDate } : {}),
          }}
          className="hover:text-foreground transition-colors"
        >
          Search
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium">Booking</span>
      </nav>

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            Complete Your Booking
          </h1>
          {isRoundTrip && (
            <Badge variant="secondary" className="gap-1">
              <Repeat className="h-3 w-3" />
              Round-trip
            </Badge>
          )}
        </div>
        <p className="mt-1 text-muted-foreground">
          Fill in passenger details for{' '}
          <span className="font-medium text-foreground">
            {schedule.route?.origin} {isRoundTrip ? '↔' : '→'} {schedule.route?.destination}
          </span>{' '}
          {isRoundTrip ? (
            <>
              on{' '}
              <span className="font-medium text-foreground">
                {new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
                  weekday: 'short', month: 'short', day: 'numeric',
                })}
              </span>
              {' → '}
              <span className="font-medium text-foreground">
                {new Date(returnDate! + 'T00:00:00').toLocaleDateString('en-US', {
                  weekday: 'short', month: 'short', day: 'numeric',
                })}
              </span>
            </>
          ) : (
            <>
              on{' '}
              <span className="font-medium text-foreground">
                {new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
                  weekday: 'short', month: 'short', day: 'numeric',
                })}
              </span>
            </>
          )}
        </p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8 flex items-center gap-3 text-sm">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            1
          </div>
          <span className="font-medium text-foreground">Passenger Details</span>
        </div>
        <div className="h-px flex-1 bg-border" />
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
            2
          </div>
          <span className="hidden text-muted-foreground sm:inline">Payment</span>
        </div>
        <div className="h-px flex-1 bg-border" />
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
            3
          </div>
          <span className="hidden text-muted-foreground sm:inline">Confirmation</span>
        </div>
      </div>

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-3">
        {/* Left: Passenger Forms */}
        <div className="lg:col-span-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              {!session?.user && (
                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <UserCircle className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 text-sm text-muted-foreground">
                      <span>Booking as guest. </span>
                      <Link
                        to="/auth/login"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Sign in
                      </Link>{' '}
                      to save your booking history.
                    </div>
                  </CardContent>
                </Card>
              )}

              {Array.from({ length: passengers }, (_, i) => (
                <PassengerForm
                  key={i}
                  index={i}
                  control={form.control}
                  isLead={i === 0}
                />
              ))}

              {/* Security note */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Shield className="h-3.5 w-3.5" />
                Your personal data is encrypted and securely processed.
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full text-base"
                disabled={submitting}
              >
                {submitting ? (
                  'Creating booking...'
                ) : (
                  <>
                    Continue to Payment
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </Form>
        </div>

        {/* Right: Trip Summary */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <TripSummary
            route={schedule.route}
            tenant={schedule.tenant}
            vessel={schedule.vessel}
            departureTime={schedule.departureTime}
            arrivalTime={schedule.arrivalTime}
            date={date}
            passengerCount={passengers}
            basePrice={outboundPricing?.basePriceTotal ?? 0}
            retributionFee={outboundPricing?.retributionFee ?? 0}
            totalPrice={outboundPricing?.totalPrice ?? 0}
            label={isRoundTrip ? 'Outbound' : undefined}
          />

          {isRoundTrip && returnSchedule && returnPricing && (
            <>
              <TripSummary
                route={returnSchedule.route}
                tenant={returnSchedule.tenant}
                vessel={returnSchedule.vessel}
                departureTime={returnSchedule.departureTime}
                arrivalTime={returnSchedule.arrivalTime}
                date={returnDate!}
                passengerCount={passengers}
                basePrice={returnPricing.basePriceTotal}
                retributionFee={returnPricing.retributionFee}
                totalPrice={returnPricing.totalPrice}
                label="Return"
              />

              {/* Combined Total */}
              <Card className="overflow-hidden border-primary/30">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Repeat className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-foreground">Round-trip Total</span>
                    </div>
                    <span className="text-xl font-bold text-primary">
                      {new Intl.NumberFormat('id-ID', {
                        style: 'currency',
                        currency: 'IDR',
                        minimumFractionDigits: 0,
                      }).format(combinedTotal)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
