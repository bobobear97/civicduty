/**
 * Commitment Review Screen
 *
 * This is the core UX for CivicDuty. For each commitment the user tracks,
 * they see ALL of the representative's votes (or decisions for non-voting
 * officials) and mark each one:
 *   SUPPORTS — this vote aligns with the commitment
 *   CONTRADICTS — this vote goes against the commitment
 *   NOT_RELATED — skip this one
 *
 * Only SUPPORTS and CONTRADICTS links count in the alignment score.
 */
import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { commitments as commitmentApi, representatives } from '@/lib/api'
import { colors, spacing, radius, typography } from '@/lib/theme'
import type {
  ApiVote, ApiDecision, ApiCommitment, AlignmentScore,
} from '@civicduty/types'

type ReviewItem =
  | { kind: 'vote'; data: ApiVote; alignment: AlignmentScore | null }
  | { kind: 'decision'; data: ApiDecision; alignment: AlignmentScore | null }

export default function CommitmentReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [commitment, setCommitment] = useState<ApiCommitment | null>(null)
  const [items, setItems] = useState<ReviewItem[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'unreviewed' | 'linked'>('all')

  // We need the rep ID from the commitment to load votes/decisions
  // The commitment API doesn't return repId directly — we load it from the commitment
  const [repId, setRepId] = useState<string | null>(null)
  const [repType, setRepType] = useState<'VOTING' | 'NON_VOTING'>('VOTING')

  async function load() {
    const c = await commitmentApi.get(id)
    setCommitment(c)

    // Determine if rep is voting or non-voting to decide what to load
    // We'll load votes by default and fall back to decisions if none
    // In production, store repId + repType on commitment response
    // For now, load both and merge
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  // Build merged list from linked votes/decisions (from commitment detail)
  // Full loading requires knowing the repId — show instructions until we support it
  const filteredItems = items.filter((item) => {
    if (filter === 'unreviewed') return item.alignment === null
    if (filter === 'linked') return item.alignment !== null
    return true
  })

  const linkedCount = items.filter((i) => i.alignment !== null).length
  const supportsCount = items.filter((i) => i.alignment === 'SUPPORTS').length
  const contradictsCount = items.filter((i) => i.alignment === 'CONTRADICTS').length

  async function handleAlign(item: ReviewItem, alignment: AlignmentScore) {
    const itemId = item.kind === 'vote' ? item.data.repVoteId : item.data.id
    setUpdatingId(itemId)
    try {
      if (item.kind === 'vote') {
        if (item.alignment === alignment) {
          await commitmentApi.unlinkVote(id, item.data.repVoteId)
        } else {
          await commitmentApi.linkVote(id, item.data.repVoteId, alignment)
        }
      } else {
        if (item.alignment === alignment) {
          await commitmentApi.unlinkDecision(id, item.data.id)
        } else {
          await commitmentApi.linkDecision(id, item.data.id, alignment)
        }
      }
      setItems((prev) =>
        prev.map((i) => {
          const iId = i.kind === 'vote' ? i.data.repVoteId : i.data.id
          if (iId !== itemId) return i
          return { ...i, alignment: i.alignment === alignment ? null : alignment }
        })
      )
    } catch (e) {
      Alert.alert('Error', (e as Error).message)
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
  }

  return (
    <View style={styles.container}>
      {/* Commitment summary */}
      {commitment && (
        <View style={styles.commitmentBanner}>
          <Text style={styles.commitmentTitle} numberOfLines={2}>{commitment.title}</Text>
          <View style={styles.bannerStats}>
            <Stat label="Supports" value={supportsCount} color={colors.supports} />
            <Stat label="Contradicts" value={contradictsCount} color={colors.contradicts} />
            <Stat label="Total reviewed" value={linkedCount} color={colors.primary} />
          </View>
        </View>
      )}

      {/* Filter tabs */}
      <View style={styles.filterBar}>
        {(['all', 'unreviewed', 'linked'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>
              {f === 'all' ? 'All' : f === 'unreviewed' ? 'Unreviewed' : 'Linked'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filteredItems.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="checkmark-circle-outline" size={48} color={colors.textDisabled} />
          <Text style={styles.emptyTitle}>
            {filter === 'unreviewed' ? 'All votes reviewed!' : 'No items to show'}
          </Text>
          <Text style={styles.emptyText}>
            {items.length === 0
              ? 'Navigate to the representative\'s Votes or Decisions tab and tap to link them to this commitment.'
              : 'Change the filter to see more items.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) =>
            item.kind === 'vote' ? item.data.repVoteId : item.data.id
          }
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <ReviewCard
              item={item}
              onAlign={handleAlign}
              updating={
                updatingId ===
                (item.kind === 'vote' ? item.data.repVoteId : item.data.id)
              }
            />
          )}
        />
      )}

      {/* Tip when no items */}
      {items.length === 0 && (
        <View style={styles.tipBanner}>
          <Ionicons name="information-circle-outline" size={18} color={colors.info} />
          <Text style={styles.tipText}>
            Go to this representative's Votes or Decisions tab, tap any item,
            and select "Link to Commitment" to add it here for review.
          </Text>
        </View>
      )}
    </View>
  )
}

function ReviewCard({
  item,
  onAlign,
  updating,
}: {
  item: ReviewItem
  onAlign: (item: ReviewItem, alignment: AlignmentScore) => void
  updating: boolean
}) {
  const isVote = item.kind === 'vote'
  const date = isVote ? item.data.date : (item.data as ApiDecision).date
  const title = isVote
    ? (item.data as ApiVote).billTitle ?? (item.data as ApiVote).question
    : (item.data as ApiDecision).title
  const subtitle = isVote
    ? `${(item.data as ApiVote).chamber} · ${(item.data as ApiVote).position} · ${(item.data as ApiVote).result}`
    : (item.data as ApiDecision).type

  return (
    <View style={[styles.card, item.alignment && styles.cardLinked]}>
      <View style={styles.cardBody}>
        <View style={styles.cardTypeRow}>
          <Text style={styles.cardType}>{isVote ? 'VOTE' : 'DECISION'}</Text>
          <Text style={styles.cardDate}>
            {new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </Text>
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>

      {updating ? (
        <ActivityIndicator size="small" color={colors.primary} style={{ padding: spacing.md }} />
      ) : (
        <View style={styles.alignButtons}>
          <AlignButton
            label="Supports"
            icon="checkmark"
            color={colors.supports}
            active={item.alignment === 'SUPPORTS'}
            onPress={() => onAlign(item, 'SUPPORTS')}
          />
          <AlignButton
            label="Contradicts"
            icon="close"
            color={colors.contradicts}
            active={item.alignment === 'CONTRADICTS'}
            onPress={() => onAlign(item, 'CONTRADICTS')}
          />
          <AlignButton
            label="Skip"
            icon="remove"
            color={colors.notRelated}
            active={item.alignment === 'NOT_RELATED'}
            onPress={() => onAlign(item, 'NOT_RELATED')}
          />
        </View>
      )}
    </View>
  )
}

function AlignButton({
  label, icon, color, active, onPress,
}: {
  label: string; icon: string; color: string; active: boolean; onPress: () => void
}) {
  return (
    <TouchableOpacity
      style={[styles.alignBtn, { borderColor: color }, active && { backgroundColor: color }]}
      onPress={onPress}
    >
      <Ionicons name={icon as 'checkmark'} size={16} color={active ? colors.textInverse : color} />
      <Text style={[styles.alignBtnLabel, { color: active ? colors.textInverse : color }]}>{label}</Text>
    </TouchableOpacity>
  )
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  commitmentBanner: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    gap: spacing.sm,
  },
  commitmentTitle: { ...typography.h4, color: colors.textInverse },
  bannerStats: { flexDirection: 'row', gap: spacing.xl },
  stat: { alignItems: 'center' },
  statValue: { ...typography.h3, fontWeight: '700' },
  statLabel: { ...typography.caption, color: 'rgba(255,255,255,0.7)' },

  filterBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterTab: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  filterTabActive: { borderBottomColor: colors.primary },
  filterTabText: { ...typography.label, color: colors.textSecondary },
  filterTabTextActive: { color: colors.primary },

  list: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxl },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  cardLinked: { borderLeftWidth: 3, borderLeftColor: colors.primary },
  cardBody: { padding: spacing.md, paddingBottom: spacing.sm },
  cardTypeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  cardType: { ...typography.caption, color: colors.primary, fontWeight: '700', letterSpacing: 0.5 },
  cardDate: { ...typography.caption, color: colors.textSecondary },
  cardTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: 4 },
  cardSubtitle: { ...typography.caption, color: colors.textSecondary },

  alignButtons: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  alignBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1.5,
  },
  alignBtnLabel: { ...typography.caption, fontWeight: '600' },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  emptyTitle: { ...typography.h3, color: colors.textPrimary, textAlign: 'center' },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },

  tipBanner: {
    flexDirection: 'row',
    gap: spacing.sm,
    margin: spacing.md,
    backgroundColor: colors.info + '18',
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'flex-start',
  },
  tipText: { ...typography.bodySmall, color: colors.info, flex: 1, lineHeight: 20 },
})
