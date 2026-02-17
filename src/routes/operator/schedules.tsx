import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useOperatorAuth } from '@/lib/operator'
import { formatCurrency } from '@/lib/booking'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Plus,
  Calendar,
  MapPin,
  Ship,
  Clock,
  DollarSign,
  Hash,
  Pencil,
  Loader2,
  Trash2,
  LayoutGrid,
  List,
  Users,
  ArrowRight,
} from 'lucide-react'
import { toast } from 'sonner'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
// Calendar order: Mon(1) → Sun(0)
const CALENDAR_DAYS = [1, 2, 3, 4, 5, 6, 0]

export const Route = createFileRoute('/operator/schedules')({
  component: SchedulesPage,
})

function SchedulesPage() {
  const { tenantId } = useOperatorAuth()

  const schedules = useQuery(
    api.schedules.listByTenant,
    tenantId ? { tenantId } : 'skip',
  )
  const routes = useQuery(api.routes.list)
  const vessels = useQuery(
    api.vessels.listByTenant,
    tenantId ? { tenantId } : 'skip',
  )

  const createSchedule = useMutation(api.schedules.create)
  const updateSchedule = useMutation(api.schedules.update)
  const toggleActive = useMutation(api.schedules.toggleActive)
  const removeSchedule = useMutation(api.schedules.remove)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    routeId: '',
    vesselId: '',
    departureTime: '',
    arrivalTime: '',
    basePrice: '',
    totalSeats: '',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6] as number[],
  })

  function resetForm() {
    setForm({
      routeId: '',
      vesselId: '',
      departureTime: '',
      arrivalTime: '',
      basePrice: '',
      totalSeats: '',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    })
    setEditId(null)
  }

  function openEdit(schedule: any) {
    setEditId(schedule._id)
    setForm({
      routeId: schedule.routeId,
      vesselId: schedule.vesselId,
      departureTime: schedule.departureTime,
      arrivalTime: schedule.arrivalTime,
      basePrice: schedule.basePrice.toString(),
      totalSeats: schedule.totalSeats.toString(),
      daysOfWeek: schedule.daysOfWeek,
    })
    setDialogOpen(true)
  }

  function toggleDay(day: number) {
    setForm((prev) => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day].sort(),
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!tenantId) return
    setSaving(true)

    try {
      if (editId) {
        await updateSchedule({
          scheduleId: editId as any,
          routeId: form.routeId as any,
          vesselId: form.vesselId as any,
          departureTime: form.departureTime,
          arrivalTime: form.arrivalTime,
          basePrice: parseInt(form.basePrice),
          totalSeats: parseInt(form.totalSeats),
          daysOfWeek: form.daysOfWeek,
        })
        toast.success('Schedule updated successfully')
      } else {
        await createSchedule({
          tenantId,
          routeId: form.routeId as any,
          vesselId: form.vesselId as any,
          departureTime: form.departureTime,
          arrivalTime: form.arrivalTime,
          basePrice: parseInt(form.basePrice),
          totalSeats: parseInt(form.totalSeats),
          daysOfWeek: form.daysOfWeek,
        })
        toast.success('Schedule created successfully')
      }
      setDialogOpen(false)
      resetForm()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save schedule')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(scheduleId: any, isActive: boolean) {
    try {
      await toggleActive({ scheduleId })
      toast.success(isActive ? 'Schedule deactivated' : 'Schedule activated')
    } catch (err: any) {
      toast.error(err.message || 'Failed to update schedule status')
    }
  }

  async function handleDelete(scheduleId: any) {
    try {
      await removeSchedule({ scheduleId })
      toast.success('Schedule deleted')
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete schedule')
    }
  }

  const activeVessels = vessels?.filter((v) => v.isActive) || []

  if (!tenantId || schedules === undefined) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="h-8 w-56 animate-pulse rounded bg-muted" />
          <div className="h-5 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  // Group schedules by day for calendar view
  function getSchedulesForDay(dayIndex: number) {
    if (!schedules) return []
    return schedules
      .filter((s) => s.daysOfWeek.includes(dayIndex))
      .sort((a, b) => a.departureTime.localeCompare(b.departureTime))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Schedule Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            Create and manage your departure schedules
          </p>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) resetForm()
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Schedule
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editId ? 'Edit Schedule' : 'Add New Schedule'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Route
                </Label>
                <Select
                  value={form.routeId}
                  onValueChange={(v) => setForm({ ...form, routeId: v })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select route" />
                  </SelectTrigger>
                  <SelectContent>
                    {routes?.map((route) => (
                      <SelectItem key={route._id} value={route._id}>
                        {route.origin} → {route.destination}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Ship className="h-3.5 w-3.5 text-muted-foreground" />
                  Vessel
                </Label>
                <Select
                  value={form.vesselId}
                  onValueChange={(v) => {
                    const vessel = activeVessels.find((ve) => ve._id === v)
                    setForm({
                      ...form,
                      vesselId: v,
                      totalSeats: vessel ? vessel.capacity.toString() : form.totalSeats,
                    })
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select vessel" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeVessels.map((vessel) => (
                      <SelectItem key={vessel._id} value={vessel._id}>
                        {vessel.name} ({vessel.capacity} seats)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    Departure Time
                  </Label>
                  <Input
                    type="time"
                    value={form.departureTime}
                    onChange={(e) =>
                      setForm({ ...form, departureTime: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    Arrival Time
                  </Label>
                  <Input
                    type="time"
                    value={form.arrivalTime}
                    onChange={(e) =>
                      setForm({ ...form, arrivalTime: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                    Base Price (IDR)
                  </Label>
                  <Input
                    type="number"
                    value={form.basePrice}
                    onChange={(e) =>
                      setForm({ ...form, basePrice: e.target.value })
                    }
                    placeholder="200000"
                    min={0}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                    Total Seats
                  </Label>
                  <Input
                    type="number"
                    value={form.totalSeats}
                    onChange={(e) =>
                      setForm({ ...form, totalSeats: e.target.value })
                    }
                    placeholder="80"
                    min={1}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  Operating Days
                </Label>
                <div className="flex flex-wrap gap-2">
                  {DAY_NAMES.map((name, i) => (
                    <Button
                      key={i}
                      type="button"
                      variant={form.daysOfWeek.includes(i) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleDay(i)}
                    >
                      {name}
                    </Button>
                  ))}
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                ) : editId ? 'Save Changes' : 'Add Schedule'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="calendar">
        <TabsList>
          <TabsTrigger value="calendar" className="gap-1.5">
            <LayoutGrid className="h-3.5 w-3.5" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="table" className="gap-1.5">
            <List className="h-3.5 w-3.5" />
            Table
          </TabsTrigger>
        </TabsList>

        {/* Weekly Calendar View */}
        <TabsContent value="calendar" className="mt-4">
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Calendar className="h-4 w-4" />
                Weekly Overview
                <span className="text-xs">({schedules?.length || 0} schedules)</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <div className="grid min-w-[700px] grid-cols-7 divide-x divide-border">
                  {CALENDAR_DAYS.map((dayIndex) => {
                    const daySchedules = getSchedulesForDay(dayIndex)
                    const isWeekend = dayIndex === 0 || dayIndex === 6

                    return (
                      <div key={dayIndex} className="flex flex-col">
                        {/* Day header */}
                        <div className={`flex items-center justify-between border-b px-2.5 py-2 ${isWeekend ? 'bg-muted/50' : 'bg-muted/20'}`}>
                          <span className={`text-xs font-semibold ${isWeekend ? 'text-muted-foreground' : 'text-foreground'}`}>
                            {DAY_NAMES[dayIndex]}
                          </span>
                          {daySchedules.length > 0 && (
                            <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-bold text-primary">
                              {daySchedules.length}
                            </span>
                          )}
                        </div>

                        {/* Schedule cards */}
                        <div className={`flex min-h-[120px] flex-col gap-1.5 p-1.5 ${isWeekend ? 'bg-muted/20' : ''}`}>
                          {daySchedules.length === 0 ? (
                            <div className="flex flex-1 items-center justify-center">
                              <span className="text-[10px] text-muted-foreground/50">
                                No trips
                              </span>
                            </div>
                          ) : (
                            daySchedules.map((schedule) => (
                              <button
                                key={schedule._id}
                                type="button"
                                onClick={() => openEdit(schedule)}
                                className={`group w-full rounded-md border p-2 text-left transition-all hover:shadow-sm ${
                                  schedule.isActive
                                    ? 'border-border bg-background hover:border-primary/40'
                                    : 'border-dashed border-muted-foreground/20 bg-muted/30 opacity-60'
                                }`}
                              >
                                {/* Time */}
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-bold text-foreground">
                                    {schedule.departureTime}
                                  </span>
                                  <ArrowRight className="h-2.5 w-2.5 text-muted-foreground" />
                                  <span className="text-[10px] text-muted-foreground">
                                    {schedule.arrivalTime}
                                  </span>
                                </div>

                                {/* Route */}
                                <p className="mt-0.5 truncate text-[11px] font-medium text-foreground">
                                  {schedule.route
                                    ? `${schedule.route.origin} → ${schedule.route.destination}`
                                    : '—'}
                                </p>

                                {/* Vessel & seats */}
                                <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                                  <Ship className="h-2.5 w-2.5" />
                                  <span className="truncate">
                                    {schedule.vessel?.name || '—'}
                                  </span>
                                  <span className="shrink-0">&middot;</span>
                                  <Users className="h-2.5 w-2.5 shrink-0" />
                                  <span className="shrink-0">{schedule.totalSeats}</span>
                                </div>

                                {/* Price */}
                                <p className="mt-0.5 text-[10px] font-semibold text-primary">
                                  {formatCurrency(schedule.basePrice)}
                                </p>

                                {/* Status indicator */}
                                {!schedule.isActive && (
                                  <span className="mt-1 inline-block rounded bg-muted px-1 text-[9px] font-medium text-muted-foreground">
                                    Inactive
                                  </span>
                                )}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Table View */}
        <TabsContent value="table" className="mt-4">
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-5 w-5 text-primary" />
                Schedules ({schedules?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Route</TableHead>
                    <TableHead>Vessel</TableHead>
                    <TableHead>Departure</TableHead>
                    <TableHead>Arrival</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Seats</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!schedules || schedules.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="py-12 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <Calendar className="h-8 w-8" />
                          <p>No schedules found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    schedules.map((schedule) => (
                      <TableRow key={schedule._id}>
                        <TableCell className="font-medium">
                          {schedule.route
                            ? `${schedule.route.origin} → ${schedule.route.destination}`
                            : '—'}
                        </TableCell>
                        <TableCell>{schedule.vessel?.name || '—'}</TableCell>
                        <TableCell>{schedule.departureTime}</TableCell>
                        <TableCell>{schedule.arrivalTime}</TableCell>
                        <TableCell>{formatCurrency(schedule.basePrice)}</TableCell>
                        <TableCell>{schedule.totalSeats}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {schedule.daysOfWeek.map((d) => (
                              <span
                                key={d}
                                className="inline-flex rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground"
                              >
                                {DAY_NAMES[d]}
                              </span>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={schedule.isActive ? 'default' : 'secondary'}
                            className="cursor-pointer text-xs"
                            onClick={() => handleToggle(schedule._id, schedule.isActive)}
                          >
                            {schedule.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEdit(schedule)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(schedule._id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
