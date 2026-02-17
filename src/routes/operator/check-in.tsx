import { createFileRoute } from '@tanstack/react-router'
import { useState, useRef, useCallback, useEffect } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useOperatorAuth } from '@/lib/operator'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  QrCode,
  CheckCircle,
  AlertCircle,
  Search,
  MapPin,
  Calendar,
  Clock,
  Users,
  RotateCcw,
  Camera,
  CameraOff,
} from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/operator/check-in')({
  component: CheckInPage,
})

function CheckInPage() {
  const { tenantId } = useOperatorAuth()
  const [reference, setReference] = useState('')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)

  const scannerRef = useRef<any>(null)
  const readerRef = useRef<HTMLDivElement>(null)

  const checkIn = useMutation(api.bookings.checkIn)

  const booking = useQuery(
    api.bookings.getByReference,
    reference.length >= 5 ? { bookingReference: reference.toUpperCase() } : 'skip',
  )

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState()
        // State 2 = SCANNING
        if (state === 2) {
          await scannerRef.current.stop()
        }
      } catch {
        // ignore cleanup errors
      }
      try {
        scannerRef.current.clear()
      } catch {
        // ignore
      }
      scannerRef.current = null
    }
  }, [])

  const startScanner = useCallback(async () => {
    setScanError(null)

    try {
      const { Html5Qrcode } = await import('html5-qrcode')

      // Wait a tick for the DOM element to render
      await new Promise((r) => setTimeout(r, 100))

      if (!readerRef.current) return

      const scanner = new Html5Qrcode(readerRef.current.id)
      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          // Try parsing as JSON (our QR format)
          let ref = decodedText
          try {
            const parsed = JSON.parse(decodedText)
            if (parsed.ref) ref = parsed.ref
          } catch {
            // Plain text reference, use as-is
          }

          setReference(ref)
          setError(null)
          setSuccess(null)
          setResult(null)
          setScanning(false)
          stopScanner()
        },
        () => {
          // QR not found in frame - ignore
        },
      )
    } catch (err: any) {
      setScanError(
        err?.message?.includes('NotAllowedError') || err?.message?.includes('Permission')
          ? 'Camera permission denied. Please allow camera access.'
          : 'Could not start camera. Make sure no other app is using it.',
      )
      setScanning(false)
    }
  }, [stopScanner])

  useEffect(() => {
    if (scanning) {
      startScanner()
    } else {
      stopScanner()
    }
  }, [scanning, startScanner, stopScanner])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopScanner()
    }
  }, [stopScanner])

  async function handleCheckIn() {
    if (!tenantId || !reference) return
    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      const res = await checkIn({
        bookingReference: reference.toUpperCase(),
        tenantId,
      })
      const msg = `Checked in ${res.passengerCount} passenger(s) for ${res.route?.origin} → ${res.route?.destination}`
      setSuccess(msg)
      setResult(res)
      toast.success(msg)
    } catch (err: any) {
      const msg = err.message || 'Check-in failed'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setReference('')
    setResult(null)
    setError(null)
    setSuccess(null)
    setScanError(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Passenger Check-in
        </h1>
        <p className="mt-1 text-muted-foreground">
          Scan QR code or enter booking reference to check in passengers
        </p>
      </div>

      <Card className="mx-auto max-w-xl overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <QrCode className="h-5 w-5 text-primary" />
            Scan or Enter Reference
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          <div className="flex gap-2">
            <Input
              placeholder="e.g. FB-20260216-A1B2"
              value={reference}
              onChange={(e) => {
                setReference(e.target.value)
                setError(null)
                setSuccess(null)
                setResult(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCheckIn()
              }}
              className="font-mono uppercase"
              autoFocus
            />
            <Button variant="outline" onClick={handleCheckIn} disabled={loading || !reference}>
              <Search className="h-4 w-4" />
            </Button>
            <Button
              variant={scanning ? 'default' : 'outline'}
              onClick={() => setScanning(!scanning)}
            >
              {scanning ? (
                <CameraOff className="h-4 w-4" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* QR Scanner */}
          {scanning && (
            <div className="overflow-hidden rounded-lg border border-border">
              <div
                id="qr-reader"
                ref={readerRef}
                className="w-full"
              />
            </div>
          )}

          {scanError && (
            <div className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{scanError}</p>
            </div>
          )}

          {/* Booking Preview */}
          {booking && !success && !error && (
            <Card>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="font-medium">
                      {booking.route?.origin} → {booking.route?.destination}
                    </span>
                  </div>
                  <Badge
                    variant={
                      booking.paymentStatus === 'paid' ? 'default' : 'secondary'
                    }
                  >
                    {booking.paymentStatus.charAt(0).toUpperCase() +
                      booking.paymentStatus.slice(1)}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{booking.departureDate}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{booking.schedule?.departureTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{booking.passengers.length} passengers</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>
                      {booking.isCheckedIn ? 'Checked in' : 'Not checked in'}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    Passengers
                  </p>
                  <div className="space-y-1.5">
                    {booking.passengers.map((p, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2.5 text-sm"
                      >
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {i + 1}
                        </div>
                        <span>
                          {p.name}{' '}
                          <span className="text-muted-foreground">
                            ({p.nationality})
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  className="w-full"
                  onClick={handleCheckIn}
                  disabled={loading || booking.isCheckedIn || booking.paymentStatus !== 'paid'}
                >
                  {booking.isCheckedIn ? (
                    'Already Checked In'
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Check In
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Success */}
          {success && (
            <div className="flex items-start gap-4 rounded-xl border border-green-500/20 bg-green-500/10 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-500/20">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="font-medium text-foreground">{success}</p>
                {result?.passengers && (
                  <div className="mt-2 space-y-1">
                    {result.passengers.map((p: any, i: number) => (
                      <p key={i} className="text-sm text-muted-foreground">
                        {i + 1}. {p.name}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-4 rounded-xl border border-destructive/20 bg-destructive/10 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/20">
                <AlertCircle className="h-5 w-5 text-destructive" />
              </div>
              <p className="text-sm font-medium text-destructive">{error}</p>
            </div>
          )}

          {(success || error) && (
            <Button variant="outline" onClick={handleReset} className="w-full">
              <RotateCcw className="mr-2 h-4 w-4" />
              Check In Another
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
