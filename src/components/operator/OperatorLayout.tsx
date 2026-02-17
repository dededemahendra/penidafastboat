import { Link, useMatchRoute } from '@tanstack/react-router'
import { useState, useEffect, useRef } from 'react'
import {
  LayoutDashboard,
  Calendar,
  Ticket,
  QrCode,
  Ship,
  MapPin,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  ChevronLeft,
  ExternalLink,
  Bell,
  CreditCard,
  XCircle,
  Check,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import ThemeToggle from '@/components/ThemeToggle'

const NAV_ITEMS = [
  { to: '/operator', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/operator/routes', label: 'Routes', icon: MapPin },
  { to: '/operator/schedules', label: 'Schedules', icon: Calendar },
  { to: '/operator/bookings', label: 'Bookings', icon: Ticket },
  { to: '/operator/check-in', label: 'Check-in', icon: QrCode },
  { to: '/operator/fleet', label: 'Fleet', icon: Ship },
  { to: '/operator/revenue', label: 'Revenue', icon: BarChart3 },
  { to: '/operator/settings', label: 'Settings', icon: Settings },
] as const

const ACTIVITY_ICONS = {
  booking: Ticket,
  payment: CreditCard,
  checkin: QrCode,
  cancelled: XCircle,
} as const

const ACTIVITY_COLORS = {
  booking: 'text-blue-500 bg-blue-500/10',
  payment: 'text-green-500 bg-green-500/10',
  checkin: 'text-purple-500 bg-purple-500/10',
  cancelled: 'text-red-500 bg-red-500/10',
} as const

type ActivityItem = {
  type: 'booking' | 'payment' | 'checkin' | 'cancelled'
  message: string
  timestamp: number
  reference: string
}

function timeAgo(timestamp: number) {
  const diff = Date.now() - timestamp
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

interface OperatorLayoutProps {
  children: React.ReactNode
  userName?: string
  companyName?: string
  recentActivity?: ActivityItem[]
}

export default function OperatorLayout({
  children,
  userName,
  companyName,
  recentActivity,
}: OperatorLayoutProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [lastSeenTimestamp, setLastSeenTimestamp] = useState<number>(() => {
    if (typeof window === 'undefined') return 0
    return Number(localStorage.getItem('operator-notif-seen') || '0')
  })
  const matchRoute = useMatchRoute()
  const initialLoadRef = useRef(true)

  // On first load with data, set lastSeen so existing items aren't "new"
  useEffect(() => {
    if (recentActivity && recentActivity.length > 0 && initialLoadRef.current) {
      const stored = Number(localStorage.getItem('operator-notif-seen') || '0')
      if (stored === 0) {
        // First ever visit — mark all as seen
        const latest = Math.max(...recentActivity.map((a) => a.timestamp))
        setLastSeenTimestamp(latest)
        localStorage.setItem('operator-notif-seen', latest.toString())
      }
      initialLoadRef.current = false
    }
  }, [recentActivity])

  const unreadCount = recentActivity
    ? recentActivity.filter((a) => a.timestamp > lastSeenTimestamp).length
    : 0

  function markAllRead() {
    if (!recentActivity || recentActivity.length === 0) return
    const latest = Math.max(...recentActivity.map((a) => a.timestamp))
    setLastSeenTimestamp(latest)
    localStorage.setItem('operator-notif-seen', latest.toString())
  }

  function handleOpenNotif(open: boolean) {
    setNotifOpen(open)
    if (open) {
      // Mark as read when opening
      markAllRead()
    }
  }

  function isActive(to: string, exact?: boolean) {
    return matchRoute({ to, fuzzy: !exact })
  }

  const navItems = (
    <nav className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.to, 'exact' in item ? item.exact : false)
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        )
      })}
    </nav>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden border-r border-border bg-card transition-all duration-200 md:flex md:flex-col ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          {!collapsed && (
            <Link to="/operator" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Ship className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-foreground">Operator</span>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setCollapsed(!collapsed)}
          >
            <ChevronLeft
              className={`h-4 w-4 transition-transform ${collapsed ? 'rotate-180' : ''}`}
            />
          </Button>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto py-4">{navItems}</div>

        {/* User */}
        <div className="border-t border-border p-3">
          {!collapsed && (
            <div className="mb-3 flex items-center gap-3 px-3">
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="bg-primary/10 text-xs text-primary">
                  {userName?.charAt(0).toUpperCase() || 'O'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {userName || 'Operator'}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {companyName || ''}
                </p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
            onClick={() => void authClient.signOut()}
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && 'Sign out'}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-4 md:px-6">
          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetHeader className="border-b border-border p-4">
                <SheetTitle className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                    <Ship className="h-4 w-4 text-primary-foreground" />
                  </div>
                  Operator
                </SheetTitle>
              </SheetHeader>
              <div className="py-4">{navItems}</div>
              <Separator />
              <div className="p-3">
                <div className="flex items-center gap-3 px-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="bg-primary/10 text-xs text-primary">
                      {userName?.charAt(0).toUpperCase() || 'O'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{userName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {companyName}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 w-full justify-start gap-2 text-destructive"
                  onClick={() => void authClient.signOut()}
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="hidden md:block">
            <h2 className="text-lg font-semibold text-foreground">
              {companyName || 'Dashboard'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {/* Notification Bell */}
            <Popover open={notifOpen} onOpenChange={handleOpenNotif}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h4 className="text-sm font-semibold">Notifications</h4>
                  {recentActivity && recentActivity.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 text-xs text-muted-foreground"
                      onClick={markAllRead}
                    >
                      <Check className="h-3 w-3" />
                      Mark read
                    </Button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {!recentActivity || recentActivity.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
                      <Bell className="h-5 w-5" />
                      <p className="text-xs">No notifications</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {recentActivity.slice(0, 15).map((activity, i) => {
                        const Icon = ACTIVITY_ICONS[activity.type]
                        const colorClass = ACTIVITY_COLORS[activity.type]
                        const isUnread = activity.timestamp > lastSeenTimestamp
                        return (
                          <div
                            key={`${activity.reference}-${activity.type}-${i}`}
                            className={`flex items-start gap-3 px-4 py-3 ${isUnread ? 'bg-muted/40' : ''}`}
                          >
                            <div
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${colorClass}`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs leading-relaxed text-foreground">
                                {activity.message}
                              </p>
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                {timeAgo(activity.timestamp)}
                              </p>
                            </div>
                            {isUnread && (
                              <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <Button variant="outline" size="sm" asChild>
              <Link to="/">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                Public Site
              </Link>
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary/10 text-xs text-primary">
                {userName?.charAt(0).toUpperCase() || 'O'}
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
