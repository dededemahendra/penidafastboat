import { Badge } from '@/components/ui/badge'

interface BookingStatusBadgeProps {
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded'
  bookingStatus: 'confirmed' | 'cancelled' | 'completed'
}

const paymentVariants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  paid: 'default',
  failed: 'destructive',
  refunded: 'secondary',
}

const paymentLabels: Record<string, string> = {
  pending: 'Payment Pending',
  paid: 'Paid',
  failed: 'Payment Failed',
  refunded: 'Refunded',
}

const bookingLabels: Record<string, string> = {
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
}

export default function BookingStatusBadge({
  paymentStatus,
  bookingStatus,
}: BookingStatusBadgeProps) {
  return (
    <div className="flex items-center gap-2">
      <Badge variant={paymentVariants[paymentStatus] ?? 'outline'}>
        {paymentLabels[paymentStatus] ?? paymentStatus}
      </Badge>
      {bookingStatus === 'cancelled' && (
        <Badge variant="destructive">
          {bookingLabels[bookingStatus]}
        </Badge>
      )}
    </div>
  )
}
