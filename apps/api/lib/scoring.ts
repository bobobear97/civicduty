import { prisma } from './prisma'
import type { ApiUserScore } from '@civicduty/types'

/**
 * Compute and persist a user's personal score for a representative.
 *
 * Formula (user-driven, % only — no letter grades):
 *   promiseKeptRate    = kept / (kept + broken) × 100
 *   voteAlignmentRate  = supporting / (supporting + contradicting) × 100
 *   compositeScore     = 0.40 × promiseKeptRate + 0.60 × voteAlignmentRate
 *
 * "Not related" links are excluded from both calculations.
 * "In progress" / "Stalled" commitments are excluded from promise rate.
 */
export async function computeScore(userId: string, representativeId: string): Promise<ApiUserScore> {
  const [commitments, voteLinks, decisionLinks] = await Promise.all([
    prisma.commitment.findMany({
      where: { representativeId, addedByUserId: userId },
      select: { status: true },
    }),
    prisma.commitmentVote.findMany({
      where: {
        userId,
        commitment: { representativeId },
        alignment: { in: ['SUPPORTS', 'CONTRADICTS'] },
      },
      select: { alignment: true },
    }),
    prisma.commitmentDecision.findMany({
      where: {
        userId,
        commitment: { representativeId },
        alignment: { in: ['SUPPORTS', 'CONTRADICTS'] },
      },
      select: { alignment: true },
    }),
  ])

  // Promise rate
  const kept = commitments.filter((c) => c.status === 'KEPT').length
  const broken = commitments.filter((c) => c.status === 'BROKEN').length
  const promiseKeptRate = kept + broken > 0 ? (kept / (kept + broken)) * 100 : null

  // Vote alignment
  const votesSupporting = voteLinks.filter((v) => v.alignment === 'SUPPORTS').length
  const votesContradicting = voteLinks.filter((v) => v.alignment === 'CONTRADICTS').length
  const decisionsSupporting = decisionLinks.filter((d) => d.alignment === 'SUPPORTS').length
  const decisionsContradicting = decisionLinks.filter((d) => d.alignment === 'CONTRADICTS').length

  const totalSupporting = votesSupporting + decisionsSupporting
  const totalContradicting = votesContradicting + decisionsContradicting
  const voteAlignmentRate =
    totalSupporting + totalContradicting > 0
      ? (totalSupporting / (totalSupporting + totalContradicting)) * 100
      : null

  // Composite — only computed if both components are available
  let compositeScore: number | null = null
  if (promiseKeptRate !== null && voteAlignmentRate !== null) {
    compositeScore = 0.4 * promiseKeptRate + 0.6 * voteAlignmentRate
  } else if (promiseKeptRate !== null) {
    compositeScore = promiseKeptRate
  } else if (voteAlignmentRate !== null) {
    compositeScore = voteAlignmentRate
  }

  // Persist to UserScore for fast dashboard reads
  await prisma.userScore.upsert({
    where: { userId_representativeId: { userId, representativeId } },
    create: {
      userId,
      representativeId,
      commitmentsKept: kept,
      commitmentsBroken: broken,
      commitmentsInProgress: commitments.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'STALLED').length,
      votesSupporting,
      votesContradicting,
      decisionsSupporting,
      decisionsContradicting,
      promiseKeptRate,
      voteAlignmentRate,
      compositeScore,
    },
    update: {
      commitmentsKept: kept,
      commitmentsBroken: broken,
      commitmentsInProgress: commitments.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'STALLED').length,
      votesSupporting,
      votesContradicting,
      decisionsSupporting,
      decisionsContradicting,
      promiseKeptRate,
      voteAlignmentRate,
      compositeScore,
    },
  })

  return {
    representativeId,
    compositeScore: compositeScore !== null ? Math.round(compositeScore * 10) / 10 : null,
    promiseKeptRate: promiseKeptRate !== null ? Math.round(promiseKeptRate * 10) / 10 : null,
    voteAlignmentRate: voteAlignmentRate !== null ? Math.round(voteAlignmentRate * 10) / 10 : null,
    commitmentsTracked: commitments.length,
    votesLinked: voteLinks.length,
    decisionsLinked: decisionLinks.length,
  }
}
