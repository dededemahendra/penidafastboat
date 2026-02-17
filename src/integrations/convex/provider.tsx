import { ConvexProvider, ConvexReactClient } from 'convex/react'

let convexClient: ConvexReactClient | null = null

function getConvexClient(): ConvexReactClient | null {
  if (convexClient) return convexClient

  const url =
    typeof window !== 'undefined'
      ? (import.meta as any).env?.VITE_CONVEX_URL
      : process.env.VITE_CONVEX_URL

  if (!url) {
    console.error('missing envar VITE_CONVEX_URL')
    return null
  }

  convexClient = new ConvexReactClient(url)
  return convexClient
}

export default function AppConvexProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const client = getConvexClient()

  if (!client) {
    return <>{children}</>
  }

  return <ConvexProvider client={client}>{children}</ConvexProvider>
}
