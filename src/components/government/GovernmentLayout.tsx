import { Link, useMatchRoute } from '@tanstack/react-router'
import { useState } from 'react'
import {
  LayoutDashboard,
  Receipt,
  Users,
  Building2,
  LogOut,
  Menu,
  ChevronLeft,
  Landmark,
  Bell,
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
import { Separator } from '@/components/ui/separator'

const NAV_ITEMS = [
  { to: '/government', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/government/retributions', label: 'Retributions', icon: Receipt },
  { to: '/government/passengers', label: 'Passengers', icon: Users },
  { to: '/government/operators', label: 'Operators', icon: Building2 },
] as const

interface GovernmentLayoutProps {
  children: React.ReactNode
  userName?: string
  notificationCount?: number
}

export default function GovernmentLayout({
  children,
  userName,
  notificationCount = 0,
}: GovernmentLayoutProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const matchRoute = useMatchRoute()

  function isActive(to: string, exact?: boolean) {
    return matchRoute({ to, fuzzy: !exact })
  }

  const sidebarContent = (
    <nav className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.to, 'exact' in item ? item.exact : false)
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? 'bg-primary/10 text-primary'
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
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          {!collapsed && (
            <Link to="/government" className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-primary" />
              <span className="font-bold text-foreground">Government</span>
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

        <div className="flex-1 overflow-y-auto py-4">{sidebarContent}</div>

        <div className="border-t border-border p-3">
          {!collapsed && (
            <div className="mb-2 px-3">
              <p className="truncate text-sm font-medium text-foreground">
                {userName || 'Government'}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                Government Portal
              </p>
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
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-4 md:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetHeader className="border-b border-border p-4">
                <SheetTitle className="flex items-center gap-2">
                  <Landmark className="h-5 w-5 text-primary" />
                  Government
                </SheetTitle>
              </SheetHeader>
              <div className="py-4">{sidebarContent}</div>
              <Separator />
              <div className="p-3">
                <p className="px-3 text-sm font-medium">{userName}</p>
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
              Government Portal
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:text-foreground"
              aria-label={`Notifications (${notificationCount})`}
            >
              <Bell className="h-4 w-4" />
              <span
                className={`absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-semibold ${
                  notificationCount > 0
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {notificationCount}
              </span>
            </button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/">View Public Site</Link>
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {userName?.charAt(0).toUpperCase() || 'G'}
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
