import { Clock, MapPin, Ship, Users, Calendar, Info } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatCurrency } from '@/lib/booking'
import { RETRIBUTION_FEE_PER_FOREIGN_PASSENGER } from '@/lib/constants'

interface TripSummaryProps {
  route: {
    origin: string
    destination: string
    durationMinutes: number
  } | null
  tenant: { companyName: string } | null
  vessel: { name: string } | null
  departureTime: string
  arrivalTime: string
  date: string
  passengerCount: number
  basePrice: number
  retributionFee: number
  totalPrice: number
  label?: string
}

export default function TripSummary({
  route,
  tenant,
  vessel,
  departureTime,
  arrivalTime,
  date,
  passengerCount,
  basePrice,
  retributionFee,
  totalPrice,
  label,
}: TripSummaryProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-muted/30 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          {label ? (
            <>
              <Badge variant="outline" className="text-xs">{label}</Badge>
              Trip Summary
            </>
          ) : (
            'Trip Summary'
          )}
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
              {route?.origin} &rarr; {route?.destination}
            </p>
            <p className="text-sm text-muted-foreground">
              ~{route?.durationMinutes} min journey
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
              {new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-3 w-3" />
              {departureTime} &rarr; {arrivalTime}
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
              {tenant?.companyName ?? 'Unknown'}
            </p>
            {vessel && (
              <p className="text-sm text-muted-foreground">{vessel.name}</p>
            )}
          </div>
        </div>

        {/* Passengers */}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Users className="h-3.5 w-3.5 text-primary" />
          </div>
          <p className="font-medium text-foreground">
            {passengerCount} passenger{passengerCount > 1 ? 's' : ''}
          </p>
        </div>

        <Separator />

        {/* Price Breakdown */}
        <div className="space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              Base fare ({passengerCount}&times;)
            </span>
            <span className="font-medium text-foreground">
              {formatCurrency(basePrice)}
            </span>
          </div>
          {retributionFee > 0 && (
            <div className="flex justify-between">
              <span className="flex items-center gap-1 text-muted-foreground">
                Retribution fee
                <span
                  className="cursor-help"
                  title={`${formatCurrency(RETRIBUTION_FEE_PER_FOREIGN_PASSENGER)} per foreign passenger`}
                >
                  <Info className="h-3 w-3" />
                </span>
              </span>
              <span className="font-medium text-foreground">
                {formatCurrency(retributionFee)}
              </span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between text-base font-bold">
            <span className="text-foreground">Total</span>
            <span className="text-primary">{formatCurrency(totalPrice)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
