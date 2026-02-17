import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { formatCurrency } from '@/lib/booking'
import {
  Ship,
  CreditCard,
  QrCode,
  Clock,
  ArrowRight,
  Search,
  FileText,
  Users,
  Waves,
  Star,
  Shield,
  Anchor,
  ChevronRight,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import SearchWidget from '@/components/SearchWidget'

export const Route = createFileRoute('/')({ component: HomePage })

function todayStr() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

const STEPS = [
  {
    icon: Search,
    step: '1',
    title: 'Search Routes',
    description:
      'Choose your origin, destination, travel date and number of passengers.',
  },
  {
    icon: FileText,
    step: '2',
    title: 'Fill Details',
    description:
      'Enter passenger information — name, nationality, and ID for each traveler.',
  },
  {
    icon: CreditCard,
    step: '3',
    title: 'Pay Securely',
    description:
      'Complete your payment via credit card, bank transfer, or e-wallet.',
  },
  {
    icon: QrCode,
    step: '4',
    title: 'Board with QR',
    description:
      'Receive your QR e-ticket instantly. Scan at the pier and board — no paper needed.',
  },
]

const FEATURES = [
  {
    icon: Clock,
    title: 'Real-time Availability',
    description: 'See live seat counts and schedules updated in real time.',
  },
  {
    icon: Shield,
    title: 'Secure Payments',
    description:
      'Payments processed securely through Midtrans with full encryption.',
  },
  {
    icon: QrCode,
    title: 'Instant E-Ticket',
    description:
      'Get your QR code e-ticket immediately after booking. No printing required.',
  },
  {
    icon: Users,
    title: 'Multiple Operators',
    description:
      'Compare prices and schedules from trusted fastboat operators.',
  },
  {
    icon: Star,
    title: 'Best Prices',
    description:
      'Book directly with operators — no hidden markups or middlemen fees.',
  },
  {
    icon: Anchor,
    title: 'Trusted Operators',
    description:
      'All operators are licensed and verified by local authorities.',
  },
]

const TESTIMONIALS = [
  {
    name: 'Sarah M.',
    country: 'Australia',
    avatar: 'S',
    text: 'Super easy to book! We got our QR code instantly and boarding was seamless. Best way to get to Nusa Penida.',
    rating: 5,
  },
  {
    name: 'Thomas K.',
    country: 'Germany',
    avatar: 'T',
    text: 'Compared several operators and found a great deal. The whole process took less than 3 minutes.',
    rating: 5,
  },
  {
    name: 'Yuki T.',
    country: 'Japan',
    avatar: 'Y',
    text: 'Very convenient! No need to go to a travel agent anymore. The e-ticket worked perfectly at the pier.',
    rating: 5,
  },
]

const ROUTE_GRADIENTS = [
  'from-blue-500/15 via-cyan-500/8 to-transparent',
  'from-emerald-500/15 via-teal-500/8 to-transparent',
  'from-violet-500/15 via-purple-500/8 to-transparent',
] as const

const ROUTE_ACCENTS = [
  'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  'bg-violet-500/10 text-violet-600 dark:text-violet-400',
] as const

function HomePage() {
  const popularRoutes = useQuery(api.routes.getPopularRoutes)
  const homeStats = useQuery(api.routes.getHomeStats)

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/8 via-primary/3 to-background px-4 pb-20 pt-12 sm:px-6 sm:pb-28 sm:pt-20 lg:px-8 lg:pt-28">
        {/* Decorative background elements */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="hidden sm:block absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-primary/[0.07] blur-3xl" />
          <div className="hidden sm:block absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-primary/[0.05] blur-3xl" />
          <div className="hidden sm:block absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/[0.03] blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl text-center">
          {/* Trust pill */}
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/80 px-4 py-2 text-sm text-muted-foreground shadow-sm backdrop-blur-sm">
            <Waves className="h-4 w-4 text-primary" />
            <span>Bali&apos;s trusted fastboat booking platform</span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
          </div>

          {/* Headline */}
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Island Hopping in Bali,{' '}
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Made Simple
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            Book fastboat tickets to Nusa Penida, Nusa Lembongan, and more.
            Compare operators, get instant e-tickets, and board with QR.
          </p>

          {/* Search Widget */}
          <div className="mx-auto mt-8 max-w-4xl rounded-2xl border border-border/60 bg-card/95 p-4 shadow-xl backdrop-blur-sm sm:mt-10 sm:p-6">
            <SearchWidget />
          </div>

          {/* Trust bar */}
          <div className="mx-auto mt-8 flex max-w-lg flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" />
              Secure payment
            </span>
            <span className="hidden h-3 w-px bg-border sm:block" />
            <span className="flex items-center gap-1.5">
              <QrCode className="h-3.5 w-3.5 text-primary" />
              Instant e-ticket
            </span>
            <span className="hidden h-3 w-px bg-border sm:block" />
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Real-time availability
            </span>
          </div>
        </div>
      </section>

      {/* Stats Band */}
      <section className="relative -mt-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-border bg-card p-6 shadow-lg sm:grid-cols-4 sm:gap-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5">
                <Ship className="h-5 w-5 text-primary" />
                <span className="text-2xl font-bold text-foreground sm:text-3xl">
                  {homeStats?.routeCount ?? '—'}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Routes</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5">
                <Anchor className="h-5 w-5 text-primary" />
                <span className="text-2xl font-bold text-foreground sm:text-3xl">
                  {homeStats?.operatorCount ?? '—'}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Operators</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5">
                <Users className="h-5 w-5 text-primary" />
                <span className="text-2xl font-bold text-foreground sm:text-3xl">
                  {homeStats
                    ? homeStats.totalPassengers > 1000
                      ? `${(homeStats.totalPassengers / 1000).toFixed(1)}K`
                      : homeStats.totalPassengers.toString()
                    : '—'}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Passengers Served
              </p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5">
                <Clock className="h-5 w-5 text-primary" />
                <span className="text-2xl font-bold text-foreground sm:text-3xl">
                  &lt;3m
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">To Book</p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Routes Section */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
              Popular Routes
            </h2>
            <p className="mt-2 text-muted-foreground">
              Top island connections with daily departures
            </p>
          </div>

          {popularRoutes && popularRoutes.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-3">
              {popularRoutes.map((route, i) => (
                <Link
                  key={route._id}
                  to="/search"
                  search={{
                    origin: route.origin,
                    destination: route.destination,
                    date: todayStr(),
                    passengers: 1,
                  }}
                  className="group"
                >
                  <Card className="h-full overflow-hidden border-border/60 transition-all hover:shadow-lg hover:border-primary/30">
                    <CardContent className="p-0">
                      {/* Gradient header */}
                      <div className={`relative bg-gradient-to-br ${ROUTE_GRADIENTS[i % 3]} px-5 pb-5 pt-5`}>
                        <div className="flex items-center justify-between">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${ROUTE_ACCENTS[i % 3]}`}>
                            <Ship className="h-5 w-5" />
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground/40 transition-all group-hover:translate-x-1 group-hover:text-primary" />
                        </div>
                        <div className="mt-4">
                          <p className="text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                            {route.origin}
                          </p>
                          <div className="my-1 flex items-center gap-2">
                            <div className="h-px flex-1 border-t border-dashed border-border" />
                            <span className="text-[11px] font-medium text-muted-foreground">
                              ~{route.durationMinutes} min
                            </span>
                            <div className="h-px flex-1 border-t border-dashed border-border" />
                          </div>
                          <p className="text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                            {route.destination}
                          </p>
                        </div>
                      </div>
                      {/* Details footer */}
                      <div className="flex items-center justify-between px-5 py-4">
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Starting from
                          </p>
                          <p className="text-base font-bold text-foreground">
                            {formatCurrency(route.startingPrice)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant="secondary" className="text-[11px]">
                            {route.departureCount} departures
                          </Badge>
                          <span className="text-[11px] text-muted-foreground">
                            {route.operatorCount} operator{route.operatorCount > 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <CardContent className="p-0">
                    <div className="space-y-3 p-5">
                      <div className="h-10 w-10 animate-pulse rounded-xl bg-muted" />
                      <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                      <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                    </div>
                    <div className="flex items-center justify-between border-t border-border px-5 py-4">
                      <div className="h-5 w-24 animate-pulse rounded bg-muted" />
                      <div className="h-5 w-20 animate-pulse rounded bg-muted" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="mt-8 text-center">
            <Button variant="outline" asChild>
              <Link
                to="/search"
                search={{
                  origin: 'Sanur',
                  destination: 'Nusa Penida',
                  date: todayStr(),
                  passengers: 1,
                }}
              >
                View all routes
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
              How It Works
            </h2>
            <p className="mt-2 text-muted-foreground">
              Book your fastboat ticket in 4 simple steps
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.step} className="relative text-center">
                {/* Connector line */}
                {i < STEPS.length - 1 && (
                  <div className="absolute left-[calc(50%+2rem)] top-7 hidden h-px w-[calc(100%-4rem)] border-t border-dashed border-border lg:block" />
                )}
                <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                  <step.icon className="h-6 w-6" />
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-background text-[10px] font-bold text-primary shadow ring-1 ring-border">
                    {step.step}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-t border-border bg-muted/20 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
              Why Book With Us
            </h2>
            <p className="mt-2 text-muted-foreground">
              A seamless booking experience from start to finish
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <Card
                key={feature.title}
                className="border border-border/50 bg-card transition-all hover:shadow-md hover:border-primary/20"
              >
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
              What Travelers Say
            </h2>
            <p className="mt-2 text-muted-foreground">
              Trusted by thousands of travelers exploring Bali&apos;s islands
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <Card
                key={t.name}
                className="border border-border/50 transition-all hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="mb-4 flex gap-0.5">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4 fill-yellow-400 text-yellow-400"
                      />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">
                    &ldquo;{t.text}&rdquo;
                  </p>
                  <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {t.avatar}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {t.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t.country}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border bg-gradient-to-br from-primary/8 via-primary/5 to-background px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Ship className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
            Ready to Explore the Islands?
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground">
            Book your fastboat ticket now and experience Bali&apos;s stunning
            islands. Instant confirmation, QR e-ticket, and the best prices from
            trusted operators.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" asChild>
              <a href="#top">
                <Search className="mr-2 h-4 w-4" />
                Search Schedules
              </a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/auth/register">Create Free Account</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
