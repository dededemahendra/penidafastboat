import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { useMemo, useState } from 'react'
import { api } from '../../convex/_generated/api'
import { searchSchema } from '@/lib/validators'
import { formatCurrency } from '@/lib/booking'
import { RETRIBUTION_FEE_PER_FOREIGN_PASSENGER } from '@/lib/constants'
import SearchWidget from '@/components/SearchWidget'
import ScheduleCard from '@/components/ScheduleCard'
import {
  Ship,
  MapPin,
  Calendar,
  Users,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Info,
  SlidersHorizontal,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type SortOption = 'time-asc' | 'time-desc' | 'price-asc' | 'price-desc'

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'time-asc', label: 'Earliest departure' },
  { value: 'time-desc', label: 'Latest departure' },
  { value: 'price-asc', label: 'Lowest price' },
  { value: 'price-desc', label: 'Highest price' },
]

export const Route = createFileRoute('/search')({
  validateSearch: (search) => searchSchema.parse(search),
  component: SearchPage,
})

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + days)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatDateLong(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function SearchPage() {
  const { origin, destination, date, passengers } = Route.useSearch()
  const navigate = useNavigate()
  const [sortBy, setSortBy] = useState<SortOption>('time-asc')
  const [operatorFilter, setOperatorFilter] = useState<string | null>(null)

  const results = useQuery(api.schedules.search, {
    origin,
    destination,
    date,
    passengers,
  })

  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const isPastDate = date < today

  // Extract unique operators
  const operators = useMemo(() => {
    if (!results) return []
    const unique = new Map<string, string>()
    for (const r of results) {
      if (r.tenant) unique.set(r.tenant.companyName, r.tenant.companyName)
    }
    return Array.from(unique.values()).sort()
  }, [results])

  // Filter and sort results
  const sortedResults = useMemo(() => {
    if (!results) return null

    let filtered = results
    if (operatorFilter) {
      filtered = filtered.filter(
        (r) => r.tenant?.companyName === operatorFilter,
      )
    }

    const sorted = [...filtered]
    switch (sortBy) {
      case 'time-asc':
        sorted.sort((a, b) => a.departureTime.localeCompare(b.departureTime))
        break
      case 'time-desc':
        sorted.sort((a, b) => b.departureTime.localeCompare(a.departureTime))
        break
      case 'price-asc':
        sorted.sort((a, b) => a.basePrice - b.basePrice)
        break
      case 'price-desc':
        sorted.sort((a, b) => b.basePrice - a.basePrice)
        break
    }

    return sorted
  }, [results, sortBy, operatorFilter])

  // Determine cheapest and earliest for badges
  const cheapestId = useMemo(() => {
    if (!sortedResults || sortedResults.length <= 1) return null
    const min = Math.min(...sortedResults.map((r) => r.basePrice))
    return sortedResults.find((r) => r.basePrice === min)?._id ?? null
  }, [sortedResults])

  const earliestId = useMemo(() => {
    if (!sortedResults || sortedResults.length <= 1) return null
    const earliest = [...sortedResults].sort((a, b) =>
      a.departureTime.localeCompare(b.departureTime),
    )[0]
    return earliest?._id ?? null
  }, [sortedResults])

  function navigateDate(offset: number) {
    const newDate = addDays(date, offset)
    if (newDate < today) return
    navigate({
      to: '/search',
      search: { origin, destination, date: newDate, passengers },
    })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Search Filters */}
      <div className="mb-6">
        <SearchWidget
          defaultValues={{ origin, destination, date, passengers }}
          compact
        />
      </div>

      {/* Route Header */}
      <div className="mb-6 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                {origin} &rarr; {destination}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDateLong(date)}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {passengers} passenger{passengers > 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Date navigation */}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateDate(-1)}
              disabled={date <= today}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline ml-1">{formatDate(addDays(date, -1))}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="font-medium"
              disabled
            >
              {formatDate(date)}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateDate(1)}
            >
              <span className="hidden sm:inline mr-1">{formatDate(addDays(date, 1))}</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Sort & Filter Bar */}
      {results && results.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Operator filter chips */}
            {operators.length > 1 && (
              <>
                <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
                <Badge
                  variant={operatorFilter === null ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setOperatorFilter(null)}
                >
                  All ({results.length})
                </Badge>
                {operators.map((op) => {
                  const count = results.filter(
                    (r) => r.tenant?.companyName === op,
                  ).length
                  return (
                    <Badge
                      key={op}
                      variant={operatorFilter === op ? 'default' : 'outline'}
                      className="cursor-pointer"
                      onClick={() =>
                        setOperatorFilter(operatorFilter === op ? null : op)
                      }
                    >
                      {op} ({count})
                    </Badge>
                  )
                })}
              </>
            )}
          </div>

          {/* Sort dropdown */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            <Select
              value={sortBy}
              onValueChange={(v) => setSortBy(v as SortOption)}
            >
              <SelectTrigger className="h-8 w-[180px] text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Results */}
      {results === undefined ? (
        // Loading skeletons
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-pulse rounded bg-muted" />
                      <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="h-8 w-14 animate-pulse rounded bg-muted" />
                      <div className="h-px flex-1 bg-muted" />
                      <div className="h-8 w-14 animate-pulse rounded bg-muted" />
                    </div>
                    <div className="h-5 w-24 animate-pulse rounded bg-muted" />
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="h-8 w-28 animate-pulse rounded bg-muted" />
                    <div className="h-9 w-24 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sortedResults && sortedResults.length > 0 ? (
        <div className="space-y-4">
          {/* Result count */}
          <p className="text-sm text-muted-foreground">
            {sortedResults.length} schedule{sortedResults.length > 1 ? 's' : ''} found
            {operatorFilter && (
              <> for <span className="font-medium text-foreground">{operatorFilter}</span></>
            )}
            {results.length > 0 && (
              <> &middot; from{' '}
                <span className="font-medium text-foreground">
                  {formatCurrency(Math.min(...results.map((r) => r.basePrice * passengers)))}
                </span>
              </>
            )}
          </p>

          {/* Retribution info */}
          <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              Foreign tourists are subject to a retribution fee of{' '}
              <span className="font-medium text-foreground">
                {formatCurrency(RETRIBUTION_FEE_PER_FOREIGN_PASSENGER)}
              </span>{' '}
              per person, collected automatically at checkout.
            </p>
          </div>

          {/* Schedule cards */}
          {sortedResults.map((schedule) => (
            <ScheduleCard
              key={schedule._id}
              schedule={schedule}
              date={date}
              passengers={passengers}
              isCheapest={cheapestId === schedule._id && cheapestId !== earliestId}
              isEarliest={earliestId === schedule._id && cheapestId !== earliestId}
            />
          ))}
        </div>
      ) : (
        // Empty state
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <Ship className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground">
                {isPastDate
                  ? 'This date has already passed'
                  : 'No schedules found'}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {isPastDate
                  ? 'Please select a future date to search for available departures.'
                  : 'Try a different date or route. Schedules may vary by day of the week.'}
              </p>
            </div>
            {!isPastDate && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateDate(-1)}
                  disabled={date <= today}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  {formatDate(addDays(date, -1))}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateDate(1)}
                >
                  {formatDate(addDays(date, 1))}
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
