import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { Anchor, Clock3, Radio, Ship } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../convex/_generated/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

import { ArrowRight } from 'lucide-react'
type BoardTab = 'all' | 'departures' | 'arrivals'
type BoardType = 'departure' | 'arrival'
type BoardStatus = 'ON TIME' | 'BOARDING' | 'DEPARTED' | 'DELAYED' | 'CANCELLED'

type PublicScheduleRecord = {
  _id: string
  daysOfWeek: Array<number>
  departureTime: string
  arrivalTime: string
  durationMinutes: number
  origin: string
  destination: string
  operatorName: string
  vesselName: string
  vesselCode: string
  pierCode: string
}

type BoardRow = {
  key: string
  type: BoardType
  status: BoardStatus
  timestamp: number
  timeLabel: string
  routeLabel: string
  operatorLabel: string
  durationLabel: string
  pierCode: string
  remarks: string
  origin: string
  destination: string
}

const REFRESH_SECONDS = 30
const BOARDING_WINDOW_MINUTES = 20
const DEPARTED_GRACE_MINUTES = 5

const STATUS_LABELS: Record<BoardStatus, string> = {
  'ON TIME': 'On time',
  BOARDING: 'Boarding',
  DEPARTED: 'Departed',
  DELAYED: 'Delayed',
  CANCELLED: 'Cancelled',
}

const STATUS_BADGE_CLASS: Record<BoardStatus, string> = {
  'ON TIME': 'bg-emerald-100 text-emerald-700',
  BOARDING: 'bg-amber-100 text-amber-700',
  DEPARTED: 'bg-slate-100 text-slate-600',
  DELAYED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-red-100 text-red-700 line-through',
}

export const Route = createFileRoute('/public-schedule')({
  component: PublicSchedulePage,
})

function parseTimeToDate(baseDate: Date, hhmm: string) {
  const [hours, minutes] = hhmm.split(':').map((part) => Number(part))
  const date = new Date(baseDate)
  date.setHours(hours || 0, minutes || 0, 0, 0)
  return date
}

function toTimeString(date: Date) {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function toClockString(date: Date) {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function toDateString(date: Date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function getBoardStatus(nowMs: number, departureMs: number): BoardStatus {
  const boardingOpensMs = departureMs - BOARDING_WINDOW_MINUTES * 60_000
  const departedAtMs = departureMs + DEPARTED_GRACE_MINUTES * 60_000

  if (nowMs >= departedAtMs) return 'DEPARTED'
  if (nowMs >= boardingOpensMs) return 'BOARDING'
  return 'ON TIME'
}

function getRemarks(
  status: BoardStatus,
  type: BoardType,
  nowMs: number,
  arrivalMs: number,
) {
  if (status === 'BOARDING') return 'Boarding in progress'
  if (status === 'DEPARTED' && type === 'arrival' && nowMs < arrivalMs) {
    return 'En route'
  }
  if (status === 'DEPARTED' && type === 'arrival') return 'Arrived'
  if (status === 'DEPARTED') return 'Departed'
  return 'Scheduled'
}

function PublicSchedulePage() {
  const [now, setNow] = useState(() => new Date())
  const [refreshInSeconds, setRefreshInSeconds] = useState(REFRESH_SECONDS)
  const [refreshToken, setRefreshToken] = useState(0)
  const [activeTab, setActiveTab] = useState<BoardTab>('all')
  const [originFilter, setOriginFilter] = useState('all')
  const [destinationFilter, setDestinationFilter] = useState('all')
  const [flashRows, setFlashRows] = useState<Array<string>>([])

  const previousStatusRef = useRef<Partial<Record<string, BoardStatus>>>({})

  const schedules = useQuery((api as any).schedules.listPublicBoard, {
    refreshToken,
  }) as Array<PublicScheduleRecord> | undefined

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRefreshInSeconds((prev) => {
        if (prev <= 1) {
          setRefreshToken((token) => (token + 1) % 2)
          return REFRESH_SECONDS
        }

        return prev - 1
      })
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [refreshInSeconds])

  const portOptions = useMemo(() => {
    if (!schedules) return []

    const uniquePorts = new Set<string>()
    for (const schedule of schedules) {
      uniquePorts.add(schedule.origin)
      uniquePorts.add(schedule.destination)
    }

    return Array.from(uniquePorts).sort((a, b) => a.localeCompare(b))
  }, [schedules])

  const rows = useMemo(() => {
    if (!schedules) return []

    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const nowMs = now.getTime()
    const todayDayIndex = now.getDay()

    const list: Array<BoardRow> = []

    for (const schedule of schedules) {
      if (!schedule.daysOfWeek.includes(todayDayIndex)) continue

      const departureDate = parseTimeToDate(today, schedule.departureTime)
      const arrivalDate = parseTimeToDate(today, schedule.arrivalTime)
      if (arrivalDate.getTime() <= departureDate.getTime()) {
        arrivalDate.setDate(arrivalDate.getDate() + 1)
      }

      const departureMs = departureDate.getTime()
      const arrivalMs = arrivalDate.getTime()
      const status = getBoardStatus(nowMs, departureMs)

      const operatorLabel = schedule.vesselCode
        ? `${schedule.operatorName} / ${schedule.vesselName} (${schedule.vesselCode})`
        : `${schedule.operatorName} / ${schedule.vesselName}`
      const routeLabel = (
        <div className="flex items-center gap-3">
          {schedule.origin} <ArrowRight className="h-4 w-4" />{' '}
          {schedule.destination}
        </div>
      )
      const durationLabel = `${schedule.durationMinutes} min`

      list.push({
        key: `${schedule._id}-departure`,
        type: 'departure',
        status,
        timestamp: departureMs,
        timeLabel: toTimeString(departureDate),
        routeLabel,
        operatorLabel,
        durationLabel,
        pierCode: schedule.pierCode,
        remarks: getRemarks(status, 'departure', nowMs, arrivalMs),
        origin: schedule.origin,
        destination: schedule.destination,
      })

      list.push({
        key: `${schedule._id}-arrival`,
        type: 'arrival',
        status,
        timestamp: arrivalMs,
        timeLabel: toTimeString(arrivalDate),
        routeLabel,
        operatorLabel,
        durationLabel,
        pierCode: schedule.pierCode,
        remarks: getRemarks(status, 'arrival', nowMs, arrivalMs),
        origin: schedule.origin,
        destination: schedule.destination,
      })
    }

    list.sort((a, b) => {
      const aDeparted = a.status === 'DEPARTED'
      const bDeparted = b.status === 'DEPARTED'

      if (aDeparted !== bDeparted) {
        return aDeparted ? 1 : -1
      }

      return a.timestamp - b.timestamp
    })

    return list
  }, [now, schedules])

  const portFilteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (originFilter !== 'all' && row.origin !== originFilter) return false
      if (
        destinationFilter !== 'all' &&
        row.destination !== destinationFilter
      ) {
        return false
      }
      return true
    })
  }, [destinationFilter, originFilter, rows])

  const tabCounts = useMemo(() => {
    const departures = portFilteredRows.filter(
      (row) => row.type === 'departure',
    ).length
    const arrivals = portFilteredRows.filter(
      (row) => row.type === 'arrival',
    ).length

    return {
      all: portFilteredRows.length,
      departures,
      arrivals,
    }
  }, [portFilteredRows])

  const visibleRows = useMemo(() => {
    if (activeTab === 'all') return portFilteredRows
    if (activeTab === 'departures') {
      return portFilteredRows.filter((row) => row.type === 'departure')
    }
    return portFilteredRows.filter((row) => row.type === 'arrival')
  }, [activeTab, portFilteredRows])

  useEffect(() => {
    const changedRows: Array<string> = []
    const nextStatusMap: Partial<Record<string, BoardStatus>> = {}

    for (const row of visibleRows) {
      nextStatusMap[row.key] = row.status
      const previousStatus = previousStatusRef.current[row.key]
      if (previousStatus !== undefined && previousStatus !== row.status) {
        changedRows.push(row.key)
      }
    }

    previousStatusRef.current = nextStatusMap

    if (changedRows.length === 0) return

    setFlashRows(changedRows)
    const timer = window.setTimeout(() => {
      setFlashRows([])
    }, 850)

    return () => window.clearTimeout(timer)
  }, [visibleRows])

  const refreshProgress =
    ((REFRESH_SECONDS - refreshInSeconds) / REFRESH_SECONDS) * 100

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src="/fastboatpenida-logo.svg"
                  alt="Penida Fastboat"
                  className="h-10 w-10"
                />
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-semibold text-foreground">
                    Public schedule
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    {toDateString(now)}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="font-mono text-3xl font-semibold tabular-nums text-foreground">
                  {toClockString(now)}
                </p>
                <p className="mt-1 inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={activeTab === 'all' ? 'default' : 'outline'}
                onClick={() => setActiveTab('all')}
              >
                All ({tabCounts.all})
              </Button>
              <Button
                type="button"
                variant={activeTab === 'departures' ? 'default' : 'outline'}
                onClick={() => setActiveTab('departures')}
              >
                Departures ({tabCounts.departures})
              </Button>
              <Button
                type="button"
                variant={activeTab === 'arrivals' ? 'default' : 'outline'}
                onClick={() => setActiveTab('arrivals')}
              >
                Arrivals ({tabCounts.arrivals})
              </Button>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <Select value={originFilter} onValueChange={setOriginFilter}>
                  <SelectTrigger className="w-[180px] bg-background">
                    <SelectValue placeholder="All origins" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All origins</SelectItem>
                    {portOptions.map((port) => (
                      <SelectItem key={port} value={port}>
                        {port}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={destinationFilter}
                  onValueChange={setDestinationFilter}
                >
                  <SelectTrigger className="w-[200px] bg-background">
                    <SelectValue placeholder="All destinations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All destinations</SelectItem>
                    {portOptions.map((port) => (
                      <SelectItem key={port} value={port}>
                        {port}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-sm text-muted-foreground">
                <span>Next refresh in {refreshInSeconds}s</span>
                <span>Auto refresh every 30s</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-1000 ease-linear"
                  style={{ width: `${refreshProgress}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3 pb-4">
          {schedules === undefined ? (
            <BoardCardSkeleton />
          ) : visibleRows.length === 0 ? (
            <EmptyBoardCard />
          ) : (
            visibleRows.map((row) => {
              const isBoarding = row.status === 'BOARDING'
              const isDeparted = row.status === 'DEPARTED'
              const isFlashing = flashRows.includes(row.key)

              return (
                <Card
                  key={row.key}
                  className={cn(
                    'transition-all',
                    isBoarding && 'border-amber-300 shadow-sm',
                    isDeparted && 'opacity-70',
                    isFlashing && 'ring-2 ring-cyan-200',
                  )}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={STATUS_BADGE_CLASS[row.status]}>
                          {STATUS_LABELS[row.status]}
                        </Badge>
                        <Badge variant="secondary">
                          {row.type === 'departure' ? 'Departure' : 'Arrival'}
                        </Badge>
                        <span className="font-mono text-lg font-semibold tabular-nums text-foreground">
                          {row.timeLabel}
                        </span>
                      </div>

                      <span className="text-sm text-muted-foreground">
                        {row.remarks}
                      </span>
                    </div>

                    <p className="text-base font-semibold text-foreground">
                      {row.routeLabel}
                    </p>

                    <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
                      <p>
                        <span className="font-medium text-foreground">
                          Operator:
                        </span>{' '}
                        {row.operatorLabel}
                      </p>
                      <p>
                        <span className="font-medium text-foreground">
                          Duration:
                        </span>{' '}
                        {row.durationLabel}
                      </p>
                      <p>
                        <span className="font-medium text-foreground">
                          Gate/Pier:
                        </span>{' '}
                        {row.pierCode}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pb-2 text-sm text-muted-foreground">
          <p className="inline-flex items-center gap-1.5">
            <Anchor className="h-4 w-4" />
            Harbour board mode
          </p>
          <p className="inline-flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-4 w-4" />
              Local display time
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Radio className="h-4 w-4" />
              Live Convex sync
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}

function BoardCardSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={`board-card-skeleton-${index}`}>
          <CardContent className="space-y-3 p-4">
            <div className="h-6 animate-pulse rounded bg-muted" />
            <div className="h-5 animate-pulse rounded bg-muted" />
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <div className="h-4 animate-pulse rounded bg-muted" />
              <div className="h-4 animate-pulse rounded bg-muted" />
              <div className="h-4 animate-pulse rounded bg-muted" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function EmptyBoardCard() {
  return (
    <Card>
      <CardContent className="flex min-h-[240px] flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Ship className="h-7 w-7 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            No schedules available
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No departures or arrivals match the current filters.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
