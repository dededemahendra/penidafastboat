import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Plus,
  MapPin,
  Clock,
  Ruler,
  Pencil,
  Loader2,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/operator/routes')({
  component: RoutesPage,
})

function RoutesPage() {
  const routes = useQuery(api.routes.listAll)
  const createRoute = useMutation(api.routes.create)
  const updateRoute = useMutation(api.routes.update)
  const toggleActive = useMutation(api.routes.toggleActive)
  const removeRoute = useMutation(api.routes.remove)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    durationMinutes: '',
    distanceKm: '',
  })

  function resetForm() {
    setForm({ origin: '', destination: '', durationMinutes: '', distanceKm: '' })
    setEditId(null)
  }

  function openEdit(route: any) {
    setEditId(route._id)
    setForm({
      origin: route.origin,
      destination: route.destination,
      durationMinutes: route.durationMinutes.toString(),
      distanceKm: route.distanceKm.toString(),
    })
    setDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    try {
      if (editId) {
        await updateRoute({
          routeId: editId as any,
          origin: form.origin,
          destination: form.destination,
          durationMinutes: parseInt(form.durationMinutes),
          distanceKm: parseFloat(form.distanceKm),
        })
        toast.success('Route updated successfully')
      } else {
        await createRoute({
          origin: form.origin,
          destination: form.destination,
          durationMinutes: parseInt(form.durationMinutes),
          distanceKm: parseFloat(form.distanceKm),
        })
        toast.success('Route created successfully')
      }
      setDialogOpen(false)
      resetForm()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save route')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(routeId: any, isActive: boolean) {
    try {
      await toggleActive({ routeId })
      toast.success(isActive ? 'Route deactivated' : 'Route activated')
    } catch (err: any) {
      toast.error(err.message || 'Failed to update route status')
    }
  }

  async function handleDelete(routeId: any) {
    try {
      await removeRoute({ routeId })
      toast.success('Route deleted')
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete route')
    }
  }

  if (routes === undefined) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
          <div className="h-5 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-80 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Route Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            Add and manage boat routes between destinations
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
              Add Route
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editId ? 'Edit Route' : 'Add New Route'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Origin
                </Label>
                <Input
                  value={form.origin}
                  onChange={(e) => setForm({ ...form, origin: e.target.value })}
                  placeholder="e.g. Sanur"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Destination
                </Label>
                <Input
                  value={form.destination}
                  onChange={(e) =>
                    setForm({ ...form, destination: e.target.value })
                  }
                  placeholder="e.g. Nusa Penida"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    Duration (minutes)
                  </Label>
                  <Input
                    type="number"
                    value={form.durationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, durationMinutes: e.target.value })
                    }
                    placeholder="45"
                    min={1}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                    Distance (km)
                  </Label>
                  <Input
                    type="number"
                    value={form.distanceKm}
                    onChange={(e) =>
                      setForm({ ...form, distanceKm: e.target.value })
                    }
                    placeholder="18"
                    min={0}
                    step="0.1"
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : editId ? (
                  'Save Changes'
                ) : (
                  'Add Route'
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5 text-primary" />
            Routes ({routes?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Origin</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Distance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!routes || routes.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <MapPin className="h-8 w-8" />
                      <p>No routes found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                routes.map((route) => (
                  <TableRow key={route._id}>
                    <TableCell className="font-medium">
                      {route.origin}
                    </TableCell>
                    <TableCell className="font-medium">
                      {route.destination}
                    </TableCell>
                    <TableCell>{route.durationMinutes} min</TableCell>
                    <TableCell>{route.distanceKm} km</TableCell>
                    <TableCell>
                      <Badge
                        variant={route.isActive ? 'default' : 'secondary'}
                        className="cursor-pointer text-xs"
                        onClick={() => handleToggle(route._id, route.isActive)}
                      >
                        {route.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => openEdit(route)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(route._id)}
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
    </div>
  )
}
