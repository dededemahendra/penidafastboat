import { betterAuth } from 'better-auth'
import { createClient } from '@convex-dev/better-auth'
import { convex } from '@convex-dev/better-auth/plugins'
import { getAuthConfigProvider } from '@convex-dev/better-auth/auth-config'
import { components } from './_generated/api'

const authConfig = {
  providers: [getAuthConfigProvider()],
}

export const betterAuthComponent = createClient(components.betterAuth)

export const createAuth = (ctx: any) => {
  return betterAuth({
    baseURL: process.env.SITE_URL!,
    database: betterAuthComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    plugins: [convex({ authConfig })],
  })
}
