/**
 * Idempotent upsert helpers.
 * All ingestion scripts route through these to avoid duplicates.
 */
import { prisma } from '../prisma'
import type { Prisma } from '@prisma/client'

// ── Representative ──

export async function upsertRepresentative(data: {
  bioguideId?: string
  openStatesId?: string
  voteSmartId?: string
  firstName: string
  lastName: string
  fullName: string
  officialType: string
  repType: string
  party?: string
  stateCode?: string
  imageUrl?: string
  websiteUrl?: string
  ballotpediaUrl?: string
}) {
  const where: Prisma.RepresentativeWhereUniqueInput = data.bioguideId
    ? { bioguideId: data.bioguideId }
    : data.openStatesId
    ? { openStatesId: data.openStatesId }
    : { voteSmartId: data.voteSmartId }

  return prisma.representative.upsert({
    where,
    create: data as Prisma.RepresentativeCreateInput,
    update: {
      firstName: data.firstName,
      lastName: data.lastName,
      fullName: data.fullName,
      party: (data.party as Prisma.RepresentativeUpdateInput['party']) ?? undefined,
      imageUrl: data.imageUrl,
      websiteUrl: data.websiteUrl,
      ballotpediaUrl: data.ballotpediaUrl,
    },
  })
}

// ── Vote ──

export async function upsertVote(data: {
  congressGovId?: string
  openStatesId?: string
  chamber: string
  stateCode?: string
  question: string
  description?: string
  date: Date
  result: string
  yeas: number
  nays: number
  present?: number
  notVoting?: number
  billId?: string
}) {
  const where: Prisma.VoteWhereUniqueInput = data.congressGovId
    ? { congressGovId: data.congressGovId }
    : { openStatesId: data.openStatesId }

  return prisma.vote.upsert({
    where,
    create: data as Prisma.VoteCreateInput,
    update: {
      result: data.result as Prisma.VoteUpdateInput['result'],
      yeas: data.yeas,
      nays: data.nays,
      present: data.present ?? 0,
      notVoting: data.notVoting ?? 0,
    },
  })
}

// ── RepVote ──

export async function upsertRepVote(data: {
  representativeId: string
  voteId: string
  position: string
}) {
  return prisma.repVote.upsert({
    where: { representativeId_voteId: { representativeId: data.representativeId, voteId: data.voteId } },
    create: data as Prisma.RepVoteCreateInput,
    update: { position: data.position as Prisma.RepVoteUpdateInput['position'] },
  })
}

// ── Bill ──

export async function upsertBill(data: {
  congressGovId?: string
  openStatesId?: string
  number: string
  title: string
  summary?: string
  fullTextUrl?: string
  status?: string
  chamber: string
  stateCode?: string
  introducedDate?: Date
  passedDate?: Date
  signedDate?: Date
  subjects?: string[]
}) {
  const where: Prisma.BillWhereUniqueInput = data.congressGovId
    ? { congressGovId: data.congressGovId }
    : { openStatesId: data.openStatesId }

  return prisma.bill.upsert({
    where,
    create: data as Prisma.BillCreateInput,
    update: {
      title: data.title,
      summary: data.summary,
      status: data.status,
      passedDate: data.passedDate,
      signedDate: data.signedDate,
      subjects: data.subjects ?? [],
    },
  })
}

// ── UpcomingVote ──

export async function upsertUpcomingVote(data: {
  chamber: string
  stateCode?: string
  scheduledDate: Date
  motionText: string
  billNumber?: string
  billId?: string
  source: string
  externalId?: string
}) {
  if (data.externalId) {
    return prisma.upcomingVote.upsert({
      where: { chamber_externalId: { chamber: data.chamber as 'SENATE' | 'HOUSE', externalId: data.externalId } },
      create: data as Prisma.UpcomingVoteCreateInput,
      update: {
        scheduledDate: data.scheduledDate,
        motionText: data.motionText,
        billNumber: data.billNumber,
        billId: data.billId,
      },
    })
  }
  // No external ID — just create (avoid duplicates by deduplicating upstream)
  return prisma.upcomingVote.create({ data: data as Prisma.UpcomingVoteCreateInput })
}
