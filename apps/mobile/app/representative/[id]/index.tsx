import { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Linking,
} from 'react-native'
import { useLocalSearchParams, Link, useNavigation } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { representatives } from '@/lib/api'
import { colors, spacing, radius, typography } from '@/lib/theme'
import { PARTY_COLORS } from '@civicduty/types'
import type { ApiRepresentativeDetail, ApiUserScore } from '@civicduty/types'

export default function RepresentativeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const navigation = useNavigation()
  const [rep, setRep] = useState<ApiRepresentativeDetail | null>(null)
  const [score, setScore] = useState<ApiUserScore | null>(null)
  const [following, setFollowing] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      representatives.get(id),
      representatives.score(id),
    ]).then(([r, s]) => {
      setRep(r)
      setScore(s)
      navigation.setOptions({ title: r.fullName })
    }).finally(() => setLoading(false))
  }, [id])

  async function toggleFollow() {
    const res = await representatives.follow(id)
    setFollowing(res.following)
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
  }
  if (!rep) return null

  const partyColor = PARTY_COLORS[rep.party]

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={[styles.header, { borderTopColor: partyColor }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.name}>{rep.fullName}</Text>
            <Text style={styles.office}>{rep.currentOffice ?? rep.officialTypeLabel}</Text>
            {rep.stateCode && <Text style={styles.state}>{rep.stateCode}</Text>}
          </View>
          <TouchableOpacity style={styles.followBtn} onPress={toggleFollow}>
            <Ionicons
              name={following ? 'star' : 'star-outline'}
              size={22}
              color={following ? colors.accent : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.badges}>
          <Badge label={rep.party} color={partyColor} />
          <Badge
            label={rep.repType === 'VOTING' ? 'Roll-call votes' : 'Executive / Judicial'}
            color={colors.primary}
          />
          {!rep.isCurrentlyServing && <Badge label="Former" color={colors.textSecondary} />}
        </View>

        {/* Links */}
        <View style={styles.linkRow}>
          {rep.websiteUrl && (
            <TouchableOpacity onPress={() => Linking.openURL(rep.websiteUrl!)}>
              <Text style={styles.externalLink}>Official Website</Text>
            </TouchableOpacity>
          )}
          {rep.ballotpediaUrl && (
            <TouchableOpacity onPress={() => Linking.openURL(rep.ballotpediaUrl!)}>
              <Text style={styles.externalLink}>Ballotpedia</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Your Score */}
      {score && (
        <View style={styles.scoreCard}>
          <Text style={styles.scoreCardTitle}>Your Alignment Score</Text>
          {score.compositeScore != null ? (
            <>
              <Text style={styles.scoreMain}>{score.compositeScore.toFixed(0)}%</Text>
              <View style={styles.scoreBarBg}>
                <View
                  style={[
                    styles.scoreBarFill,
                    {
                      width: `${score.compositeScore}%`,
                      backgroundColor:
                        score.compositeScore >= 70
                          ? colors.success
                          : score.compositeScore >= 40
                          ? colors.warning
                          : colors.error,
                    },
                  ]}
                />
              </View>
              <View style={styles.scoreBreakdown}>
                {score.promiseKeptRate != null && (
                  <ScoreComponent label="Promises kept" value={score.promiseKeptRate} />
                )}
                {score.voteAlignmentRate != null && (
                  <ScoreComponent label="Vote alignment" value={score.voteAlignmentRate} />
                )}
              </View>
              <Text style={styles.scoreBasis}>
                Based on {score.commitmentsTracked} commitment{score.commitmentsTracked !== 1 ? 's' : ''},{' '}
                {score.votesLinked} vote link{score.votesLinked !== 1 ? 's' : ''},
                {score.decisionsLinked > 0 ? ` ${score.decisionsLinked} decision links` : ''}
              </Text>
            </>
          ) : (
            <Text style={styles.scoreEmpty}>
              No score yet. Add commitments and link votes to start tracking.
            </Text>
          )}
        </View>
      )}

      {/* Navigation tiles */}
      <View style={styles.tileGrid}>
        <NavTile href={`/representative/${id}/commitments`} icon="ribbon-outline" label="Commitments" />
        {rep.repType === 'VOTING' ? (
          <NavTile href={`/representative/${id}/votes`} icon="checkmark-circle-outline" label="Votes" />
        ) : (
          <NavTile href={`/representative/${id}/decisions`} icon="document-text-outline" label="Decisions" />
        )}
        <NavTile href={`/representative/${id}/social`} icon="chatbubble-outline" label="Posts" />
        <NavTile href={`/representative/${id}/notes`} icon="create-outline" label="My Notes" />
      </View>

      {/* Term history */}
      {rep.terms.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Term History</Text>
          {rep.terms.map((t, i) => (
            <View key={i} style={styles.termRow}>
              <View style={styles.termDot} />
              <View>
                <Text style={styles.termOffice}>{t.officeTitle}</Text>
                <Text style={styles.termDates}>
                  {new Date(t.startDate).getFullYear()} –{' '}
                  {t.endDate ? new Date(t.endDate).getFullYear() : 'Present'}
                  {' · '}{t.party}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  )
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color + '22', borderColor: color + '44' }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  )
}

function NavTile({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link href={href as `/${string}`} asChild>
      <TouchableOpacity style={styles.tile}>
        <Ionicons name={icon as 'ribbon-outline'} size={26} color={colors.primary} />
        <Text style={styles.tileLabel}>{label}</Text>
      </TouchableOpacity>
    </Link>
  )
}

function ScoreComponent({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.scoreComponent}>
      <Text style={styles.scoreComponentLabel}>{label}</Text>
      <Text style={styles.scoreComponentValue}>{value.toFixed(0)}%</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderTopWidth: 4,
    gap: spacing.sm,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { ...typography.h2, color: colors.textPrimary },
  office: { ...typography.body, color: colors.textSecondary, marginTop: 2 },
  state: { ...typography.bodySmall, color: colors.textSecondary },
  followBtn: { padding: spacing.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  badgeText: { ...typography.caption, fontWeight: '600' },
  linkRow: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  externalLink: { ...typography.bodySmall, color: colors.primary, textDecorationLine: 'underline' },

  scoreCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  scoreCardTitle: { ...typography.h4, color: colors.textPrimary },
  scoreMain: { ...typography.h1, color: colors.primary, textAlign: 'center', paddingVertical: spacing.sm },
  scoreBarBg: {
    height: 8,
    backgroundColor: colors.divider,
    borderRadius: 4,
    overflow: 'hidden',
  },
  scoreBarFill: { height: 8, borderRadius: 4 },
  scoreBreakdown: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.xs },
  scoreComponent: { alignItems: 'center' },
  scoreComponentLabel: { ...typography.caption, color: colors.textSecondary },
  scoreComponentValue: { ...typography.h4, color: colors.textPrimary },
  scoreBasis: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  scoreEmpty: { ...typography.body, color: colors.textSecondary, textAlign: 'center', paddingVertical: spacing.md },

  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  tileLabel: { ...typography.label, color: colors.textPrimary, textAlign: 'center' },

  section: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  sectionTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.xs },
  termRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  termDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  termOffice: { ...typography.body, color: colors.textPrimary },
  termDates: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
})
