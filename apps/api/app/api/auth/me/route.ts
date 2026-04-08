import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import type { AuthTokenPayload } from '@civicduty/types'

export const GET = requireAuth(async (_req: NextRequest, user: AuthTokenPayload) => {
  const dbUser = await prisma.user.findUnique({
    where: { id: user.sub },
    select: { id: true, email: true, displayName: true },
  })
  if (!dbUser) {
    return Response.json({ message: 'User not found' }, { status: 404 })
  }
  return Response.json(dbUser)
})
