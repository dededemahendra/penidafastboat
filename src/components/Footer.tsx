import { Link } from '@tanstack/react-router'
import { Ship, Waves, MapPin, Mail, Phone, Clock } from 'lucide-react'
import { Separator } from '@/components/ui/separator'

const POPULAR_ROUTES = [
  { from: 'Sanur', to: 'Nusa Penida' },
  { from: 'Sanur', to: 'Nusa Lembongan' },
  { from: 'Kusamba', to: 'Nusa Penida' },
  { from: 'Nusa Penida', to: 'Nusa Lembongan' },
]

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function Footer() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg ">
                <svg width="20" height="20">
                  <image
                    href="/fastboatpenida-logo.svg"
                    width="20"
                    height="20"
                  />
                </svg>
              </div>
              <span className="text-lg font-bold text-foreground">
                Penida Fastboat
              </span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Bali&apos;s trusted fastboat booking platform. Compare operators,
              book online, and get your e-ticket instantly.
            </p>
            <div className="mt-4 space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" />
                <span>support@fastboat.id</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5" />
                <span>+62 361 xxx xxxx</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5" />
                <span>Daily 06:00 - 18:00 WITA</span>
              </div>
            </div>
          </div>

          {/* Popular Routes */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Popular Routes
            </h3>
            <ul className="mt-3 space-y-2.5">
              {POPULAR_ROUTES.map((r) => (
                <li key={`${r.from}-${r.to}`}>
                  <Link
                    to="/search"
                    search={{
                      origin: r.from,
                      destination: r.to,
                      date: todayStr(),
                      passengers: 1,
                    }}
                    className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <MapPin className="h-3 w-3 shrink-0" />
                    {r.from} &rarr; {r.to}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2.5">
              <li>
                <Link
                  to="/"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/my-bookings"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  My Bookings
                </Link>
              </li>
              <li>
                <Link
                  to="/auth/login"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/auth/register"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Departures */}
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Departure Harbors
            </h3>
            <ul className="mt-3 space-y-2.5">
              {[
                'Sanur Harbor',
                'Kusamba Port',
                'Toyapakeh (Nusa Penida)',
                'Mushroom Bay (Lembongan)',
              ].map((loc) => (
                <li
                  key={loc}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground"
                >
                  <Waves className="h-3 w-3 shrink-0" />
                  {loc}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Fastboat. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Fast &amp; reliable island transfers in Bali
          </p>
        </div>
      </div>
    </footer>
  )
}
