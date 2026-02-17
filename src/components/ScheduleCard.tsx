import { Link } from '@tanstack/react-router'
import { Clock, Users, Ship, ArrowRight, Zap, Tag, Check } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/booking'

interface ScheduleCardProps {
  schedule: {
    _id: string
    departureTime: string
    arrivalTime: string
    basePrice: number
    totalSeats: number
    availableSeats: number
    route: {
      origin: string
      destination: string
      durationMinutes: number
    }
    tenant: { companyName: string } | null
    vessel: { name: string } | null
  }
  date: string
  passengers: number
  isCheapest?: boolean
  isEarliest?: boolean
  selectable?: boolean
  selected?: boolean
  onSelect?: () => void
}

export default function ScheduleCard({
  schedule,
  date,
  passengers,
  isCheapest,
  isEarliest,
  selectable,
  selected,
  onSelect,
}: ScheduleCardProps) {
  const seatsLow = schedule.availableSeats <= 5
  const totalPrice = schedule.basePrice * passengers
  const bookedPercent = Math.round(
    ((schedule.totalSeats - schedule.availableSeats) / schedule.totalSeats) * 100,
  )

  return (
    <Card
      className={`group transition-all ${
        selectable
          ? `cursor-pointer ${selected ? 'border-primary ring-2 ring-primary/20 shadow-md' : 'hover:border-primary/30 hover:shadow-md'}`
          : 'hover:shadow-md hover:border-primary/30'
      }`}
      onClick={selectable ? onSelect : undefined}
    >
      <CardContent className="p-5">
        {/* Badges row */}
        {(isCheapest || isEarliest || selected) && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {selected && (
              <Badge className="gap-1 text-xs font-medium">
                <Check className="h-3 w-3" />
                Selected
              </Badge>
            )}
            {isCheapest && (
              <Badge variant="secondary" className="gap-1 text-xs font-medium text-primary">
                <Tag className="h-3 w-3" />
                Best Price
              </Badge>
            )}
            {isEarliest && (
              <Badge variant="secondary" className="gap-1 text-xs font-medium text-primary">
                <Zap className="h-3 w-3" />
                Earliest
              </Badge>
            )}
          </div>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: Schedule Info */}
          <div className="flex-1 space-y-3">
            {/* Operator & Vessel */}
            <div className="flex items-center gap-2">
              <Ship className="h-4 w-4 text-primary" />
              <span className="font-semibold text-foreground">
                {schedule.tenant?.companyName ?? 'Unknown Operator'}
              </span>
              {schedule.vessel && (
                <span className="text-sm text-muted-foreground">
                  &middot; {schedule.vessel.name}
                </span>
              )}
            </div>

            {/* Timeline */}
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-xl font-bold text-foreground">
                  {schedule.departureTime}
                </p>
                <p className="text-xs text-muted-foreground">
                  {schedule.route.origin}
                </p>
              </div>
              <div className="flex flex-1 flex-col items-center gap-1 px-2">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {schedule.route.durationMinutes} min
                </span>
                <div className="relative flex w-full items-center">
                  <div className="h-px flex-1 border-t border-dashed border-muted-foreground/40" />
                  <Ship className="mx-1 h-3 w-3 shrink-0 text-primary" />
                  <div className="h-px flex-1 border-t border-dashed border-muted-foreground/40" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-foreground">
                  {schedule.arrivalTime}
                </p>
                <p className="text-xs text-muted-foreground">
                  {schedule.route.destination}
                </p>
              </div>
            </div>

            {/* Seats info + progress bar */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-muted-foreground" />
                <Badge variant={seatsLow ? 'destructive' : 'secondary'}>
                  {schedule.availableSeats} seat{schedule.availableSeats !== 1 ? 's' : ''} left
                </Badge>
              </div>
              <div className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-muted sm:block">
                <div
                  className={`h-full rounded-full transition-all ${
                    bookedPercent >= 80
                      ? 'bg-destructive'
                      : bookedPercent >= 50
                        ? 'bg-yellow-500'
                        : 'bg-primary'
                  }`}
                  style={{ width: `${bookedPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Price & CTA */}
          <div className="flex items-center justify-between gap-4 border-t border-border pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:pl-6 sm:border-l sm:min-w-[170px]">
            <div className="text-right">
              {passengers > 1 && (
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(schedule.basePrice)} &times; {passengers}
                </p>
              )}
              <p className="text-2xl font-bold text-primary">
                {formatCurrency(totalPrice)}
              </p>
              <p className="text-xs text-muted-foreground">
                {passengers > 1 ? `total for ${passengers} pax` : 'per person'}
              </p>
            </div>
            {selectable ? (
              <div className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors ${
                selected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-muted-foreground/30'
              }`}>
                {selected && <Check className="h-4 w-4" />}
              </div>
            ) : (
              <Button asChild className="shrink-0">
                <Link
                  to="/booking/new"
                  search={{
                    scheduleId: schedule._id,
                    date,
                    passengers,
                  }}
                >
                  Book Now
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
