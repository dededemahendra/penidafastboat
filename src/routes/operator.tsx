import { createFileRoute, Outlet } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useOperatorAuth } from '@/lib/operator'
import OperatorLayout from '@/components/operator/OperatorLayout'

export const Route = createFileRoute('/operator')({
  component: OperatorLayoutRoute,
})

function OperatorLayoutRoute() {
  const { session, tenantId, isOperator, isLoading } = useOperatorAuth()

  const tenant = useQuery(
    api.operator.getTenant,
    tenantId ? { tenantId } : 'skip',
  )
  const recentActivity = useQuery(
    api.operator.getRecentActivity,
    tenantId ? { tenantId } : 'skip',
  )

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!isOperator) {
    return null
  }

  return (
    <OperatorLayout
      userName={session?.user?.name || 'Operator'}
      companyName={tenant?.companyName || ''}
      recentActivity={recentActivity ?? undefined}
    >
      <Outlet />
    </OperatorLayout>
  )
}
