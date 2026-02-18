import { internalAction } from './_generated/server'
import { api } from './_generated/api'
import { v } from 'convex/values'

export const sendBookingConfirmation = internalAction({
  args: {
    bookingId: v.id('bookings'),
    toEmail: v.string(),
    toName: v.string(),
  },
  handler: async (ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      console.warn(
        '[emails] RESEND_API_KEY not set in Convex environment — skipping booking confirmation email.' +
          ' Run: npx convex env set RESEND_API_KEY <your-key>',
      )
      return
    }

    const booking = await ctx.runQuery(api.bookings.getById, {
      bookingId: args.bookingId,
    })
    if (!booking) {
      console.warn('[emails] Booking not found for email:', args.bookingId)
      return
    }

    const siteUrl = process.env.SITE_URL ?? 'http://localhost:3000'
    const from = process.env.EMAIL_FROM ?? 'onboarding@resend.dev'

    const isRoundTrip = !!booking.linkedBooking
    const subject = isRoundTrip
      ? `Round-Trip Booking Confirmed — ${booking.bookingReference}`
      : `Booking Confirmed — ${booking.bookingReference}`

    const html = buildConfirmationHtml(booking, siteUrl)

    console.log('[emails] Sending booking confirmation to:', args.toEmail, 'from:', from)

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [args.toEmail], subject, html }),
    })

    if (!res.ok) {
      const body = await res.text()
      const msg = `Resend error ${res.status}: ${body}`
      console.error('[emails]', msg)
      throw new Error(msg)
    }

    const data = (await res.json()) as { id: string }
    console.log('[emails] Booking confirmation sent:', data.id, '→', args.toEmail)
  },
})

// ─── SVG icon helper ──────────────────────────────────────────────────────────

function icon(paths: string, size = 13, color = '#9ca3af'): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle">${paths}</svg>`
}

// Lucide SVG path data
const I = {
  check:      '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  navigation: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  calendar:   '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  clock:      '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  anchor:     '<circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/>',
  building:   '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="16" y2="15"/>',
  users:      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
  repeat:     '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  hash:       '<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="14" y1="3" y2="21"/>',
}

// ─── Layout helpers ───────────────────────────────────────────────────────────

function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

/** A single labeled data row inside a card table */
function dataRow(
  iconPaths: string,
  label: string,
  value: string,
  opts: { bold?: boolean; mono?: boolean; last?: boolean } = {},
): string {
  const border = opts.last ? '' : 'border-bottom:1px solid #f3f4f6;'
  const fw = opts.bold ? 'font-weight:600;' : ''
  const ff = opts.mono ? "font-family:'Courier New',monospace;font-size:12px;" : ''
  return `<tr>
    <td style="padding:9px 0 9px 14px;width:22px;vertical-align:middle;${border}">${icon(iconPaths)}</td>
    <td style="padding:9px 6px;color:#6b7280;font-size:12px;vertical-align:middle;white-space:nowrap;${border}">${label}</td>
    <td style="padding:9px 14px 9px 0;color:#111827;font-size:13px;text-align:right;vertical-align:middle;${border}${fw}${ff}">${value}</td>
  </tr>`
}

/** A card with a header row (icon + title) and inner content */
function card(
  titleIcon: string,
  titleColor: string,
  title: string,
  body: string,
): string {
  return `<div style="background:#fff;border-radius:8px;border:1px solid #e5e7eb;overflow:hidden;margin-bottom:10px">
  <table style="width:100%;border-collapse:collapse;background:#f9fafb;border-bottom:1px solid #e5e7eb">
    <tr>
      <td style="padding:10px 14px;width:22px;vertical-align:middle">${icon(titleIcon, 14, titleColor)}</td>
      <td style="padding:10px 14px 10px 4px;font-size:13px;font-weight:600;color:#111827;vertical-align:middle">${title}</td>
    </tr>
  </table>
  ${body}
</div>`
}

// ─── Trip section ─────────────────────────────────────────────────────────────

function buildTripSection(booking: any, label: 'One-Way' | 'Outbound' | 'Return'): string {
  const rows: string[] = []

  if (booking.route) {
    rows.push(dataRow(I.arrowRight, 'Route', `${booking.route.origin} → ${booking.route.destination}`, { bold: true }))
  }
  rows.push(dataRow(I.calendar, 'Date', booking.departureDate))
  if (booking.schedule?.departureTime) {
    const t = booking.schedule.arrivalTime
      ? `${booking.schedule.departureTime} – ${booking.schedule.arrivalTime}`
      : booking.schedule.departureTime
    rows.push(dataRow(I.clock, 'Departure', t))
  }
  if (booking.vessel?.name) {
    rows.push(dataRow(I.anchor, 'Vessel', booking.vessel.name))
  }
  if (booking.tenant?.companyName) {
    rows.push(dataRow(I.building, 'Operator', booking.tenant.companyName))
  }
  rows.push(dataRow(I.users, 'Passengers', `${booking.passengers.length} pax`))
  if (label === 'Return') {
    rows.push(dataRow(I.hash, 'Reference', booking.bookingReference, { mono: true, last: true }))
  } else {
    // mark last row
    rows[rows.length - 1] = rows[rows.length - 1].replace(
      'border-bottom:1px solid #f3f4f6;',
      '',
    )
  }

  const titles = { 'One-Way': 'Trip Details', Outbound: 'Outbound Trip', Return: 'Return Trip' }
  const titleIcon = label === 'Return' ? I.repeat : I.navigation
  const titleColor = label === 'Return' ? '#7c3aed' : '#1d4ed8'

  return card(
    titleIcon,
    titleColor,
    titles[label],
    `<table style="width:100%;border-collapse:collapse">${rows.join('')}</table>`,
  )
}

// ─── Main template ────────────────────────────────────────────────────────────

function buildConfirmationHtml(booking: any, siteUrl: string): string {
  const isRoundTrip = !!booking.linkedBooking
  const year = new Date().getFullYear()
  const bookingUrl = `${siteUrl}/booking/${booking.bookingReference}`

  // Trip sections
  const tripSections = isRoundTrip
    ? buildTripSection(booking, 'Outbound') + buildTripSection(booking.linkedBooking, 'Return')
    : buildTripSection(booking, 'One-Way')

  // Passengers
  const passengerRows = booking.passengers
    .map(
      (p: any, i: number) => `<tr>
      <td style="padding:8px 6px 8px 14px;color:#9ca3af;font-size:12px;${i < booking.passengers.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : ''}">${i + 1}</td>
      <td style="padding:8px 6px;color:#111827;font-size:13px;font-weight:500;${i < booking.passengers.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : ''}">${p.name}</td>
      <td style="padding:8px 14px 8px 6px;color:#6b7280;font-size:12px;text-align:right;${i < booking.passengers.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : ''}">${p.nationality}</td>
    </tr>`,
    )
    .join('')

  const passengersSection = card(
    I.users,
    '#059669',
    'Passengers',
    `<table style="width:100%;border-collapse:collapse">${passengerRows}</table>`,
  )

  // Payment
  const retributionTotal = (booking.retributionFee ?? 0) + (booking.linkedBooking?.retributionFee ?? 0)
  const totalPaid = booking.totalPrice + (booking.linkedBooking?.totalPrice ?? 0)

  const ticketRows = isRoundTrip
    ? `<tr>
        <td style="padding:6px 0;color:#6b7280;font-size:12px">Outbound tickets</td>
        <td style="padding:6px 0;text-align:right;color:#111827;font-size:13px">${formatIDR(booking.basePrice)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:12px">Return tickets</td>
        <td style="padding:6px 0;text-align:right;color:#111827;font-size:13px">${formatIDR(booking.linkedBooking.basePrice)}</td>
      </tr>`
    : `<tr>
        <td style="padding:6px 0;color:#6b7280;font-size:12px">Tickets</td>
        <td style="padding:6px 0;text-align:right;color:#111827;font-size:13px">${formatIDR(booking.basePrice)}</td>
      </tr>`

  const retributionRow = retributionTotal > 0
    ? `<tr>
        <td style="padding:6px 0;color:#6b7280;font-size:12px">Retribution fee</td>
        <td style="padding:6px 0;text-align:right;color:#111827;font-size:13px">${formatIDR(retributionTotal)}</td>
      </tr>`
    : ''

  const paymentSection = card(
    I.creditCard,
    '#1d4ed8',
    'Payment Summary',
    `<div style="padding:12px 14px">
      <table style="width:100%;border-collapse:collapse">
        ${ticketRows}
        ${retributionRow}
        <tr><td colspan="2" style="padding:8px 0 0"><div style="border-top:1px solid #e5e7eb"></div></td></tr>
        <tr>
          <td style="padding:8px 0 2px;font-size:13px;font-weight:700;color:#111827">Total Paid</td>
          <td style="padding:8px 0 2px;text-align:right;font-size:16px;font-weight:700;color:#1d4ed8">${formatIDR(totalPaid)}</td>
        </tr>
      </table>
    </div>`,
  )

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Booking Confirmation</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
<div style="max-width:520px;margin:0 auto;padding:20px 14px">

  <!-- Header -->
  <div style="background:#1d4ed8;border-radius:10px;padding:24px 20px;text-align:center;margin-bottom:12px">
    <div style="width:40px;height:40px;background:rgba(255,255,255,0.15);border-radius:50%;margin:0 auto 10px;line-height:40px;text-align:center">
      ${icon(I.check, 20, '#ffffff')}
    </div>
    <h1 style="color:#fff;margin:0 0 3px;font-size:18px;font-weight:700;letter-spacing:-0.3px">Booking Confirmed</h1>
    <p style="color:rgba(255,255,255,0.7);margin:0;font-size:12px">Your fastboat ticket is ready</p>
  </div>

  <!-- Reference -->
  <div style="background:#fff;border-radius:8px;padding:14px 16px;margin-bottom:12px;text-align:center;border:1.5px dashed #93c5fd">
    <p style="margin:0 0 3px;color:#9ca3af;font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:600">Booking Reference</p>
    <p style="margin:0;color:#1d4ed8;font-size:24px;letter-spacing:5px;font-family:'Courier New',monospace;font-weight:700">${booking.bookingReference}</p>
    ${isRoundTrip ? `<p style="margin:4px 0 0;color:#7c3aed;font-size:14px;letter-spacing:3px;font-family:'Courier New',monospace;font-weight:500">${booking.linkedBooking.bookingReference}</p>` : ''}
  </div>

  <!-- Trip section(s) -->
  ${tripSections}

  <!-- Passengers -->
  ${passengersSection}

  <!-- Payment -->
  ${paymentSection}

  <!-- CTA -->
  <div style="text-align:center;margin:14px 0">
    <a href="${bookingUrl}" style="display:inline-block;background:#1d4ed8;color:#fff;padding:11px 28px;border-radius:7px;text-decoration:none;font-weight:600;font-size:13px">
      View Booking Details
    </a>
  </div>

  <!-- Footer -->
  <div style="text-align:center;color:#9ca3af;font-size:11px;padding:4px 0 16px">
    <p style="margin:0 0 2px">Show your booking reference at the port for check-in.</p>
    <p style="margin:0">© ${year} Fastboat Ticket. All rights reserved.</p>
  </div>

</div>
</body>
</html>`
}
