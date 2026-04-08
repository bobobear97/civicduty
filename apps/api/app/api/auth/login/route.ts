import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { comparePassword, signToken } from '@/lib/auth'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ message: 'Invalid request' }, { status: 400 })
  }

  const { email, password } = parsed.data

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return Response.json({ message: 'Invalid email or password' }, { status: 401 })
  }

  const valid = await comparePassword(password, user.passwordHash)
  if (!valid) {
    return Response.json({ message: 'Invalid email or password' }, { status: 401 })
  }

  const token = await signToken({ sub: user.id, email: user.email })
  return Response.json({
    token,
    user: { id: user.id, email: user.email, displayName: user.displayName },
  })
}
