import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import type { AuthTokenPayload } from '@civicduty/types'
import { NextRequest } from 'next/server'

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'change-me-in-production'
)
const EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '7d'

export async function signToken(payload: Omit<AuthTokenPayload, 'iat' | 'exp'>): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(EXPIRES_IN)
    .sign(secret)
}

export async function verifyToken(token: string): Promise<AuthTokenPayload> {
  const { payload } = await jwtVerify(token, secret)
  return payload as unknown as AuthTokenPayload
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function getUserFromRequest(req: NextRequest): Promise<AuthTokenPayload | null> {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return null
  const token = auth.slice(7)
  try {
    return await verifyToken(token)
  } catch {
    return null
  }
}

export function requireAuth(fn: (req: NextRequest, user: AuthTokenPayload) => Promise<Response>) {
  return async (req: NextRequest) => {
    const user = await getUserFromRequest(req)
    if (!user) {
      return Response.json({ message: 'Unauthorized' }, { status: 401 })
    }
    return fn(req, user)
  }
}
