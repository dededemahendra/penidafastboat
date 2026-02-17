import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { authClient } from '@/lib/auth-client'
import type { Id } from '../../convex/_generated/dataModel'

export function useOperatorAuth() {
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const navigate = useNavigate()
  const [hasWaited, setHasWaited] = useState(false)

  // Give session time to initialize on first mount
  useEffect(() => {
    const timer = setTimeout(() => setHasWaited(true), 500)
    return () => clearTimeout(timer)
  }, [])

  const userId = session?.user?.id
  const profile = useQuery(
    api.userProfiles.getByUserId,
    userId ? { userId } : 'skip',
  )

  // Loading if:
  // 1. Haven't waited for session init yet
  // 2. Session is pending
  // 3. Have userId but profile query hasn't returned
  const isLoading =
    !hasWaited || sessionPending || (userId !== undefined && profile === undefined)

  const isOperator = profile?.role === 'operator' && profile?.tenantId != null
  const tenantId = profile?.tenantId as Id<'tenants'> | undefined

  useEffect(() => {
    if (!isLoading && !isOperator) {
      void navigate({ to: '/' })
    }
  }, [isLoading, isOperator, navigate])

  return {
    session,
    tenantId,
    isOperator,
    isLoading,
    profile,
  }
}
