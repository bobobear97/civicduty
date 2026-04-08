import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { computeScore } from '@/lib/scoring'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const score = await computeScore(user.sub, params.id)
  return Response.json(score)
}
