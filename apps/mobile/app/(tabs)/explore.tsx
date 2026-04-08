import { useState, useCallback } from 'react'
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native'
import { Link } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { representatives } from '@/lib/api'
import { colors, spacing, radius, typography } from '@/lib/theme'
import { PARTY_COLORS } from '@civicduty/types'
import type { ApiRepresentative } from '@civicduty/types'

const LEVEL_FILTERS = [
  { label: 'All', officialType: undefined },
  { label: 'Federal', officialType: 'US_SENATOR,US_REPRESENTATIVE,PRESIDENT' },
  { label: 'State', officialType: 'STATE_SENATOR,STATE_REPRESENTATIVE,GOVERNOR' },
  { label: 'Local', officialType: 'MAYOR,CITY_COUNCIL,SCHOOL_BOARD,SHERIFF' },
]

export default function ExploreScreen() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ApiRepresentative[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [activeFilter, setActiveFilter] = useState(0)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 20

  const search = useCallback(
    async (q: string, filterIdx: number, p = 1) => {
      setLoading(true)
      try {
        const filter = LEVEL_FILTERS[filterIdx]
        const res = await representatives.search({
          q,
          officialType: filter?.officialType,
          page: p,
          pageSize: PAGE_SIZE,
        })
        setResults(p === 1 ? res.data : (prev) => [...prev, ...res.data])
        setTotal(res.total)
        setPage(p)
      } finally {
        setLoading(false)
      }
    },
    []
  )

  function handleQueryChange(text: string) {
    setQuery(text)
    if (text.length >= 2 || text.length === 0) {
      search(text, activeFilter)
    }
  }

  function handleFilterChange(idx: number) {
    setActiveFilter(idx)
    search(query, idx)
  }

  function loadMore() {
    if (!loading && results.length < total) {
      search(query, activeFilter, page + 1)
    }
  }

  return (
    <View style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, state, office…"
          placeholderTextColor={colors.textDisabled}
          value={query}
          onChangeText={handleQueryChange}
          returnKeyType="search"
          onSubmitEditing={() => search(query, activeFilter)}
          autoCapitalize="none"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => handleQueryChange('')}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Level filters */}
      <View style={styles.filterRow}>
        {LEVEL_FILTERS.map((f, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.filterChip, activeFilter === i && styles.filterChipActive]}
            onPress={() => handleFilterChange(i)}
          >
            <Text style={[styles.filterChipText, activeFilter === i && styles.filterChipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Results count */}
      {total > 0 && (
        <Text style={styles.resultCount}>{total.toLocaleString()} representatives found</Text>
      )}

      <FlatList
        data={results}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <RepSearchResult rep={item} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? null : (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={40} color={colors.textDisabled} />
              <Text style={styles.emptyText}>
                {query.length > 0
                  ? 'No results found. Try a different name or filter.'
                  : 'Search for a representative by name, state, or office type.'}
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          loading ? (
            <View style={styles.loadingFooter}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : null
        }
      />
    </View>
  )
}

function RepSearchResult({ rep }: { rep: ApiRepresentative }) {
  return (
    <Link href={`/representative/${rep.id}`} asChild>
      <TouchableOpacity style={styles.repCard}>
        <View style={[styles.partyBar, { backgroundColor: PARTY_COLORS[rep.party] }]} />
        <View style={styles.repBody}>
          <Text style={styles.repName}>{rep.fullName}</Text>
          <Text style={styles.repOffice}>
            {rep.currentOffice ?? rep.officialTypeLabel}
            {rep.stateCode ? ` · ${rep.stateCode}` : ''}
          </Text>
          <View style={styles.chipRow}>
            <View style={[styles.chip, { backgroundColor: PARTY_COLORS[rep.party] + '22' }]}>
              <Text style={[styles.chipText, { color: PARTY_COLORS[rep.party] }]}>
                {rep.party}
              </Text>
            </View>
            <View style={[styles.chip, rep.repType === 'VOTING' ? styles.chipVoting : styles.chipNonVoting]}>
              <Text style={styles.chipText}>
                {rep.repType === 'VOTING' ? 'Voting' : 'Non-voting'}
              </Text>
            </View>
            {!rep.isCurrentlyServing && (
              <View style={styles.chipFormer}>
                <Text style={styles.chipText}>Former</Text>
              </View>
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
      </TouchableOpacity>
    </Link>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    margin: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.textPrimary },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterChipText: { ...typography.label, color: colors.textSecondary },
  filterChipTextActive: { color: colors.textInverse },
  resultCount: {
    ...typography.caption,
    color: colors.textSecondary,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  list: { padding: spacing.md, gap: spacing.xs, paddingTop: 0 },
  repCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: spacing.xs,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  partyBar: { width: 4, alignSelf: 'stretch' },
  repBody: { flex: 1, padding: spacing.md },
  repName: { ...typography.h4, color: colors.textPrimary },
  repOffice: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  chipVoting: { backgroundColor: colors.primary + '18' },
  chipNonVoting: { backgroundColor: colors.textSecondary + '18' },
  chipFormer: { backgroundColor: colors.textDisabled + '33' },
  chipText: { ...typography.caption, color: colors.textSecondary },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  loadingFooter: { paddingVertical: spacing.lg, alignItems: 'center' },
})
