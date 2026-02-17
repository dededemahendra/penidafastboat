import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { useMemo, useState } from 'react'
import { api } from '../../convex/_generated/api'
import { authClient } from '@/lib/auth-client'
import { formatCurrency } from '@/lib/booking'
import BookingStatusBadge from '@/components/BookingStatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Ticket,
  MapPin,
  Calendar,
  LogIn,
  ChevronRight,
  Clock,
  Ship,
  Users,
  Search,
  Anchor,
} from 'lucide-react'

type FilterStatus = 'all' | 'paid' | 'pending'

export const Route = createFileRoute('/my-bookings')({
  component: MyBookingsPage,
})

function MyBookingsPage() {
  const { data: session, isPending: authLoading } = authClient.useSession()
  const [filter, setFilter] = useState<FilterStatus>('all')

  const bookings = useQuery(
    api.bookings.listByUser,
    session?.user?.id ? { userId: session.user.id } : 'skip',
  )

  const filtered = useMemo(() => {
    if (!bookings) return []
    if (filter === 'all') return bookings
    return bookings.filter((b) => b.paymentStatus === filter)
  }, [bookings, filter])

  const counts = useMemo(() => {
    if (!bookings) return { all: 0, paid: 0, pending: 0 }
    return {
      all: bookings.length,
      paid: bookings.filter((b) => b.paymentStatus === 'paid').length,
      pending: bookings.filter((b) => b.paymentStatus === 'pending').length,
    }
  }, [bookings])

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 space-y-2">
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
          <div className="h-5 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <LogIn className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-foreground">
          Sign in to view your bookings
        </h2>
        <p className="mt-2 text-muted-foreground">
          Create an account or sign in to see your booking history.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link to="/auth/login">
              <LogIn className="mr-2 h-4 w-4" />
              Sign In
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/auth/register">Create Account</Link>
          </Button>
        </div>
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
        <span className="font-medium text-foreground">My Bookings</span>
      </nav>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          My Bookings
        </h1>
        <p className="mt-1 text-muted-foreground">
          View and manage your fastboat trip bookings
        </p>
      </div>

      {bookings === undefined ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <Anchor className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground">
                No bookings yet
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Book your first fastboat trip to see it here.
              </p>
            </div>
            <Button asChild>
              <Link to="/">
                <Search className="mr-2 h-4 w-4" />
                Search Trips
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Filter tabs */}
          <div className="mb-6 flex items-center gap-2">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'paid', label: 'Confirmed' },
                { key: 'pending', label: 'Pending' },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  filter === key
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs ${
                    filter === key
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-background text-muted-foreground'
                  }`}
                >
                  {counts[key]}
                </span>
              </button>
            ))}
          </div>

          {/* Booking list */}
          {filtered.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 py-12">
                <Ticket className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  No {filter === 'paid' ? 'confirmed' : 'pending'} bookings
                  found.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filtered.map((booking) => (
                <Link
                  key={booking._id}
                  to="/booking/$id"
                  params={{ id: booking.bookingReference }}
                  className="group block"
                >
                  <Card className="overflow-hidden transition-shadow hover:shadow-md">
                    <CardContent className="p-0">
                      <div className="flex">
                        {/* Left accent bar */}
                        <div
                          className={`w-1.5 shrink-0 ${
                            booking.paymentStatus === 'paid'
                              ? 'bg-green-500'
                              : booking.paymentStatus === 'pending'
                                ? 'bg-yellow-500'
                                : 'bg-destructive'
                          }`}
                        />

                        <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1 space-y-2">
                            {/* Reference & status */}
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-bold text-foreground">
                                {booking.bookingReference}
                              </span>
                              <BookingStatusBadge
                                paymentStatus={booking.paymentStatus}
                                bookingStatus={booking.bookingStatus}
                              />
                            </div>

                            {/* Route */}
                            <div className="flex items-center gap-1.5 text-foreground">
                              <MapPin className="h-3.5 w-3.5 text-primary" />
                              <span className="font-medium">
                                {booking.route?.origin} &rarr;{' '}
                                {booking.route?.destination}
                              </span>
                            </div>

                            {/* Details row */}
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground sm:gap-x-4 sm:text-sm">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {new Date(
                                  booking.departureDate + 'T00:00:00',
                                ).toLocaleDateString('en-US', {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" />
                                {booking.schedule?.departureTime}
                              </span>
                              <span className="flex items-center gap-1">
                                <Ship className="h-3.5 w-3.5" />
                                {booking.tenant?.companyName}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="h-3.5 w-3.5" />
                                {booking.passengers.length} pax
                              </span>
                            </div>
                          </div>

                          {/* Price */}
                          <div className="flex items-center sm:items-end">
                            <p className="text-lg font-bold text-primary">
                              {formatCurrency(booking.totalPrice)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
