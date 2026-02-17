import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useOperatorAuth } from '@/lib/operator'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Landmark,
  Hash,
  User,
  Save,
  Loader2,
  Globe,
} from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/operator/settings')({
  component: SettingsPage,
})

function SectionHeader({ icon: Icon, title }: { icon: any; title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
      <Icon className="h-4 w-4 text-primary" />
      {title}
    </h3>
  )
}

function SettingsPage() {
  const { tenantId } = useOperatorAuth()
  const tenant = useQuery(
    api.operator.getTenant,
    tenantId ? { tenantId } : 'skip',
  )
  const updateTenant = useMutation(api.operator.updateTenant)

  const [companyName, setCompanyName] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [contact, setContact] = useState({
    email: '',
    phone: '',
    address: '',
  })
  const [bank, setBank] = useState({
    accountName: '',
    accountNumber: '',
    bankName: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (tenant) {
      setCompanyName(tenant.companyName)
      setSubdomain(tenant.subdomain || '')
      setContact(tenant.contact)
      setBank(tenant.bankAccount)
    }
  }, [tenant])

  async function handleSaveAll(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!tenantId) return
    setSaving(true)

    try {
      await updateTenant({
        tenantId,
        companyName,
        subdomain,
        contact,
        bankAccount: bank,
      })
      toast.success('Settings saved')
    } catch (err: any) {
      toast.error(err.message || 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    if (!tenant) return
    setCompanyName(tenant.companyName)
    setSubdomain(tenant.subdomain || '')
    setContact(tenant.contact)
    setBank(tenant.bankAccount)
  }

  if (!tenantId || tenant === undefined) {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your company profile and account details
        </p>
      </div>

      <form onSubmit={handleSaveAll} className="space-y-4">
        {/* Company Profile */}
        <Card>
          <CardContent className="space-y-3 p-4">
            <SectionHeader icon={Building2} title="Company Profile" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Building2 className="h-3 w-3 text-muted-foreground" />
                  Company Name
                </Label>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Ocean Express"
                  className="h-8 text-sm"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Globe className="h-3 w-3 text-muted-foreground" />
                  Subdomain
                </Label>
                <div className="flex items-center gap-1.5">
                  <Input
                    value={subdomain}
                    onChange={(e) => setSubdomain(e.target.value)}
                    placeholder="e.g. angelbillabong"
                    className="h-8 flex-1 text-sm"
                  />
                  <span className="shrink-0 text-xs text-muted-foreground">
                    .fastboat.id
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card>
          <CardContent className="space-y-3 p-4">
            <SectionHeader icon={Phone} title="Contact Information" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Mail className="h-3 w-3 text-muted-foreground" />
                  Email
                </Label>
                <Input
                  type="email"
                  value={contact.email}
                  onChange={(e) =>
                    setContact({ ...contact, email: e.target.value })
                  }
                  placeholder="contact@company.com"
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Phone className="h-3 w-3 text-muted-foreground" />
                  Phone
                </Label>
                <Input
                  value={contact.phone}
                  onChange={(e) =>
                    setContact({ ...contact, phone: e.target.value })
                  }
                  placeholder="+62 812-3456-7890"
                  className="h-8 text-sm"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs">
                <MapPin className="h-3 w-3 text-muted-foreground" />
                Address
              </Label>
              <Textarea
                value={contact.address}
                onChange={(e) =>
                  setContact({ ...contact, address: e.target.value })
                }
                rows={2}
                placeholder="Jl. Raya Sanur No. 1, Bali"
                className="text-sm"
              />
            </div>
          </CardContent>
        </Card>

        {/* Bank Account */}
        <Card>
          <CardContent className="space-y-3 p-4">
            <SectionHeader icon={Landmark} title="Bank Account" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <User className="h-3 w-3 text-muted-foreground" />
                  Account Name
                </Label>
                <Input
                  value={bank.accountName}
                  onChange={(e) =>
                    setBank({ ...bank, accountName: e.target.value })
                  }
                  placeholder="PT Ocean Express"
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Hash className="h-3 w-3 text-muted-foreground" />
                  Account Number
                </Label>
                <Input
                  value={bank.accountNumber}
                  onChange={(e) =>
                    setBank({ ...bank, accountNumber: e.target.value })
                  }
                  placeholder="1234567890"
                  className="h-8 font-mono text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Landmark className="h-3 w-3 text-muted-foreground" />
                  Bank Name
                </Label>
                <Input
                  value={bank.bankName}
                  onChange={(e) =>
                    setBank({ ...bank, bankName: e.target.value })
                  }
                  placeholder="e.g. BCA, BNI, Mandiri"
                  className="h-8 text-sm"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sticky Save Bar */}
        <div className="sticky bottom-0 z-10 border-t border-border bg-background/95 py-3 backdrop-blur">
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
