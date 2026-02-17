import { createFileRoute, Outlet } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useGovernmentAuth } from '@/lib/government'
import GovernmentLayout from '@/components/government/GovernmentLayout'

export const Route = createFileRoute('/government')({
  component: GovernmentLayoutRoute,
})

function GovernmentLayoutRoute() {
  const { session, isGovernment, isLoading } = useGovernmentAuth()
  const stats = useQuery(api.government.getDashboardStats, {})

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!isGovernment) {
    return null
  }

  return (
    <GovernmentLayout
      userName={session?.user?.name || 'Government'}
      recentRetributions={stats?.recentRetributions ?? undefined}
    >
      <Outlet />
    </GovernmentLayout>
  )
}
