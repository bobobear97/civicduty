import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

const updateSchema = z.object({
  streetAddress: z.string().optional(),
  city: z.string().optional(),
  stateCode: z.string().length(2).toUpperCase().optional(),
  zip: z.string().optional(),
  county: z.string().optional(),
})

export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const location = await prisma.locationProfile.findUnique({
    where: { userId: user.sub },
    include: { localDistricts: { include: { jurisdiction: true } } },
  })

  if (!location) return Response.json(null)

  return Response.json({
    streetAddress: location.streetAddress,
    city: location.city,
    stateCode: location.stateCode,
    zip: location.zip,
    county: location.county,
    congressionalDistrict: location.congressionalDistrict,
    stateLegDistrictUpper: location.stateLegDistrictUpper,
    stateLegDistrictLower: location.stateLegDistrictLower,
    localDistricts: location.localDistricts.map((d) => ({
      type: d.districtType,
      jurisdictionName: d.jurisdiction.name,
    })),
  })
}

export async function PUT(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ message: parsed.error.errors[0].message }, { status: 400 })
  }

  const location = await prisma.locationProfile.upsert({
    where: { userId: user.sub },
    create: { userId: user.sub, ...parsed.data },
    update: parsed.data,
  })

  return Response.json({
    streetAddress: location.streetAddress,
    city: location.city,
    stateCode: location.stateCode,
    zip: location.zip,
    county: location.county,
    congressionalDistrict: location.congressionalDistrict,
    stateLegDistrictUpper: location.stateLegDistrictUpper,
    stateLegDistrictLower: location.stateLegDistrictLower,
  })
}
