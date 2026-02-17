import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { authClient } from '@/lib/auth-client'

export function useGovernmentAuth() {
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

  const isLoading =
    !hasWaited || sessionPending || (userId !== undefined && profile === undefined)

  const isGovernment = profile?.role === 'government'

  useEffect(() => {
    if (!isLoading && !isGovernment) {
      void navigate({ to: '/' })
    }
  }, [isLoading, isGovernment, navigate])

  return {
    session,
    isGovernment,
    isLoading,
    profile,
  }
}
