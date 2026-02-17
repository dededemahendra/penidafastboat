import { QRCodeSVG } from 'qrcode.react'

interface BookingQRCodeProps {
  data: string
  size?: number
}

export default function BookingQRCode({ data, size = 200 }: BookingQRCodeProps) {
  return (
    <div className="inline-flex flex-col items-center gap-2 rounded-lg border border-border bg-white p-4">
      <QRCodeSVG value={data} size={size} level="M" />
      <p className="text-xs text-muted-foreground">Scan for check-in</p>
    </div>
  )
}
