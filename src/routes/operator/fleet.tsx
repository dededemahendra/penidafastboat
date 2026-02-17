import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useOperatorAuth } from '@/lib/operator'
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
import { Plus, Ship, Users, Hash, Pencil, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/operator/fleet')({
  component: FleetPage,
})

function FleetPage() {
  const { tenantId } = useOperatorAuth()
  const vessels = useQuery(
    api.vessels.listByTenant,
    tenantId ? { tenantId } : 'skip',
  )
  const createVessel = useMutation(api.vessels.create)
  const updateVessel = useMutation(api.vessels.update)
  const toggleActive = useMutation(api.vessels.toggleActive)
  const removeVessel = useMutation(api.vessels.remove)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    capacity: '',
    registrationNumber: '',
  })

  function resetForm() {
    setForm({ name: '', capacity: '', registrationNumber: '' })
    setEditId(null)
  }

  function openEdit(vessel: any) {
    setEditId(vessel._id)
    setForm({
      name: vessel.name,
      capacity: vessel.capacity.toString(),
      registrationNumber: vessel.registrationNumber,
    })
    setDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!tenantId) return
    setSaving(true)

    try {
      if (editId) {
        await updateVessel({
          vesselId: editId as any,
          name: form.name,
          capacity: parseInt(form.capacity),
          registrationNumber: form.registrationNumber,
        })
        toast.success('Vessel updated successfully')
      } else {
        await createVessel({
          tenantId,
          name: form.name,
          capacity: parseInt(form.capacity),
          registrationNumber: form.registrationNumber,
        })
        toast.success('Vessel created successfully')
      }
      setDialogOpen(false)
      resetForm()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save vessel')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(vesselId: any, isActive: boolean) {
    try {
      await toggleActive({ vesselId })
      toast.success(isActive ? 'Vessel deactivated' : 'Vessel activated')
    } catch (err: any) {
      toast.error(err.message || 'Failed to update vessel status')
    }
  }

  async function handleDelete(vesselId: any) {
    try {
      await removeVessel({ vesselId })
      toast.success('Vessel deleted')
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete vessel')
    }
  }

  if (!tenantId || vessels === undefined) {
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
            Fleet Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            Add and manage your vessels and their capacity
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
              Add Vessel
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editId ? 'Edit Vessel' : 'Add New Vessel'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Ship className="h-3.5 w-3.5 text-muted-foreground" />
                  Vessel Name
                </Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Blue Horizon"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  Capacity (seats)
                </Label>
                <Input
                  type="number"
                  value={form.capacity}
                  onChange={(e) =>
                    setForm({ ...form, capacity: e.target.value })
                  }
                  placeholder="e.g. 80"
                  min={1}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                  Registration Number
                </Label>
                <Input
                  value={form.registrationNumber}
                  onChange={(e) =>
                    setForm({ ...form, registrationNumber: e.target.value })
                  }
                  placeholder="e.g. BL-001"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                ) : editId ? 'Save Changes' : 'Add Vessel'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Ship className="h-5 w-5 text-primary" />
            Vessels ({vessels?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Registration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!vessels || vessels.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-12 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Ship className="h-8 w-8" />
                      <p>No vessels found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                vessels.map((vessel) => (
                  <TableRow key={vessel._id}>
                    <TableCell className="font-medium">{vessel.name}</TableCell>
                    <TableCell>{vessel.capacity} seats</TableCell>
                    <TableCell className="font-mono text-sm">
                      {vessel.registrationNumber}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={vessel.isActive ? 'default' : 'secondary'}
                        className="cursor-pointer text-xs"
                        onClick={() => handleToggle(vessel._id, vessel.isActive)}
                      >
                        {vessel.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => openEdit(vessel)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(vessel._id)}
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
