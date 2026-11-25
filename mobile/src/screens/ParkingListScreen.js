import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import {
  listParkingLocations,
  createParkingLocation,
  deleteParkingLocation,
  ApiError,
} from '../api';
import { AssetIcon } from '../components/AssetIcon';
import { BrandMark } from '../components/BrandMark';
import { EmptyStateArt } from '../components/EmptyStateArt';
import { colors } from '../theme/colors';

const STATUS_META = {
  draft: {
    label: 'Draft',
    bg: 'rgba(135,141,149,0.16)',
    fg: colors.secondary,
  },
  under_review: {
    label: 'In review',
    bg: 'rgba(253,202,94,0.45)',
    fg: colors.secondaryDeep,
  },
  need_more_documents: {
    label: 'Needs docs',
    bg: 'rgba(253,202,94,0.45)',
    fg: colors.secondaryDeep,
  },
  active: {
    label: 'Live',
    bg: 'rgba(52,177,127,0.18)',
    fg: colors.secondary,
  },
  approved: {
    label: 'Live',
    bg: 'rgba(52,177,127,0.18)',
    fg: colors.secondary,
  },
  rejected: {
    label: 'Rejected',
    bg: colors.errorSoft,
    fg: colors.secondaryDeep,
  },
  suspended: {
    label: 'Suspended',
    bg: colors.errorSoft,
    fg: colors.secondaryDeep,
  },
};

function canDelete(status) {
  return (
    status === 'draft' ||
    status === 'approved' ||
    status === 'active' ||
    status === 'rejected' ||
    status === 'need_more_documents'
  );
}

function statusMeta(status) {
  return STATUS_META[status] || STATUS_META.draft;
}

function primaryAction(loc) {
  if (loc.status === 'draft') {
    return { label: 'Continue setup', kind: 'onboarding' };
  }
  if (loc.status === 'rejected' || loc.status === 'need_more_documents') {
    return { label: 'Fix and resubmit', kind: 'onboarding' };
  }
  if (loc.status === 'active' || loc.status === 'approved') {
    return { label: 'Manage', kind: 'manage' };
  }
  return null;
}

function locationDetail(loc) {
  if (loc.status === 'draft') {
    return `Step ${loc.onboardingStep ?? 0} of 5`;
  }
  if (
    (loc.status === 'rejected' || loc.status === 'need_more_documents') &&
    loc.reviewNote
  ) {
    return loc.reviewNote;
  }
  if (loc.addressLine1) return loc.addressLine1;
  return String(loc.status || '').replace(/_/g, ' ');
}

function countByStatus(locations) {
  return locations.reduce(
    (acc, loc) => {
      const key = loc.status || 'draft';
      if (key === 'active' || key === 'approved') acc.live += 1;
      else if (key === 'under_review' || key === 'need_more_documents') {
        acc.review += 1;
      } else if (key === 'draft') acc.draft += 1;
      else if (key === 'rejected') acc.rejected += 1;
      return acc;
    },
    { live: 0, review: 0, draft: 0, rejected: 0 },
  );
}

function StatusChip({ status }) {
  const meta = statusMeta(status);
  return (
    <View style={[styles.chip, { backgroundColor: meta.bg }]}>
      <Text style={[styles.chipText, { color: meta.fg }]}>{meta.label}</Text>
    </View>
  );
}

function StatPill({ value, label }) {
  return (
    <View style={styles.statPill}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ParkingCard({ loc, deleting, actionsDisabled, onPrimary, onDelete }) {
  const action = primaryAction(loc);
  const meta = statusMeta(loc.status);
  const isLive = loc.status === 'active' || loc.status === 'approved';
  const capacityLine = isLive
    ? `${loc.availableSpots ?? '—'} open · ${loc.capacity ?? '—'} capacity`
    : loc.capacity
      ? `${loc.capacity} spot${loc.capacity === 1 ? '' : 's'}`
      : null;

  return (
    <Animated.View entering={FadeInDown.duration(320)} style={styles.card}>
      <View style={styles.cardTop}>
        {loc.coverImageUrl ? (
          <Image source={{ uri: loc.coverImageUrl }} style={styles.coverThumb} />
        ) : (
          <View style={[styles.mark, { backgroundColor: meta.bg }]}>
            <Text style={[styles.markText, { color: meta.fg }]}>
              {(loc.name || 'P').charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.cardCopy}>
          <Text numberOfLines={1} style={styles.cardTitle}>
            {loc.name || 'Untitled draft'}
          </Text>
          <Text numberOfLines={2} style={styles.cardDetail}>
            {locationDetail(loc)}
          </Text>
        </View>
        <StatusChip status={loc.status} />
      </View>

      {capacityLine || loc.bookingsPaused ? (
        <View style={styles.metaRow}>
          {capacityLine ? (
            <Text style={styles.metaText}>{capacityLine}</Text>
          ) : null}
          {loc.bookingsPaused ? (
            <View style={styles.pauseBadge}>
              <Text style={styles.pauseBadgeText}>Paused</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {(loc.status === 'rejected' || loc.status === 'need_more_documents') &&
      loc.reviewNote ? (
        <View style={styles.noteBox}>
          <Text style={styles.noteLabel}>Review note</Text>
          <Text style={styles.noteBody}>{loc.reviewNote}</Text>
        </View>
      ) : null}

      <View style={styles.cardActions}>
        {action ? (
          <TouchableOpacity
            activeOpacity={0.88}
            disabled={actionsDisabled}
            onPress={onPrimary}
            style={[styles.primaryBtn, actionsDisabled && styles.dimmed]}
          >
            <Text style={styles.primaryBtnText}>{action.label}</Text>
          </TouchableOpacity>
        ) : null}

        {canDelete(loc.status) ? (
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={actionsDisabled}
            onPress={onDelete}
            style={[styles.deleteBtn, actionsDisabled && styles.dimmed]}
          >
            {deleting ? (
              <ActivityIndicator color={colors.error} />
            ) : (
              <Text style={styles.deleteBtnText}>Delete</Text>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </Animated.View>
  );
}

export function ParkingListScreen({ navigation }) {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);

  const stats = useMemo(() => countByStatus(locations), [locations]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await listParkingLocations();
      setLocations(result.data?.locations || []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load parkings.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      load();
    });
    return unsub;
  }, [navigation, load]);

  async function startOnboarding() {
    setBusy(true);
    setError(null);
    try {
      const result = await createParkingLocation();
      const id = result.data?.location?.id;
      navigation.navigate('ParkingOnboarding', { id });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not start onboarding.',
      );
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(loc) {
    const title = loc.name || 'Untitled draft';
    const isLive = loc.status === 'approved' || loc.status === 'active';
    Alert.alert(
      'Delete parking?',
      isLive
        ? `“${title}” will be removed from your list and taken offline.`
        : `“${title}” will be permanently deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeLocation(loc.id),
        },
      ],
    );
  }

  async function removeLocation(id) {
    setDeletingId(id);
    setError(null);
    try {
      await deleteParkingLocation(id);
      setLocations((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not delete parking.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  function openPrimary(loc) {
    const action = primaryAction(loc);
    if (!action) return;
    if (action.kind === 'manage') {
      navigation.navigate('ManageParking', { id: loc.id });
      return;
    }
    navigation.navigate('ParkingOnboarding', { id: loc.id });
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <LinearGradient
        colors={['#EAF6F0', colors.surface, colors.surface]}
        locations={[0, 0.26, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
            accessibilityRole="button"
            accessibilityLabel="Back to home"
            style={styles.backBtn}
          >
            <AssetIcon
              name="arrow"
              size={18}
              color={colors.secondaryDeep}
              style={{ transform: [{ scaleX: -1 }] }}
            />
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <BrandMark variant="wordmark" size={28} />
          </View>
          <View style={styles.headerSpacer} />
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  load();
                }}
                tintColor={colors.primary}
              />
            }
          >
            <Animated.View entering={FadeIn.duration(280)}>
              <Text style={styles.title}>Your parkings</Text>
              <Text style={styles.subtitle}>
                Manage live listings, finish drafts, and resubmit when review
                asks for changes.
              </Text>
            </Animated.View>

            {locations.length > 0 ? (
              <Animated.View
                entering={FadeInDown.duration(320).delay(40)}
                style={styles.statsRow}
              >
                <StatPill value={stats.live} label="Live" />
                <StatPill value={stats.review} label="In review" />
                <StatPill value={stats.draft} label="Drafts" />
                {stats.rejected > 0 ? (
                  <StatPill value={stats.rejected} label="Rejected" />
                ) : null}
              </Animated.View>
            ) : null}

            <TouchableOpacity
              activeOpacity={0.9}
              disabled={busy}
              onPress={startOnboarding}
              style={[styles.addBtn, busy && styles.dimmed]}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <View style={styles.addPlus}>
                    <Text style={styles.addPlusText}>+</Text>
                  </View>
                  <Text style={styles.addBtnText}>
                    {locations.length ? 'Add another parking' : 'Add your first parking'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {locations.length === 0 ? (
              <Animated.View
                entering={FadeInDown.duration(360)}
                style={styles.empty}
              >
                <EmptyStateArt size="lg" />
                <Text style={styles.emptyTitle}>No parkings yet</Text>
                <Text style={styles.emptyBody}>
                  Set basics, capacity and pricing, then submit for PARKAR
                  review.
                </Text>
              </Animated.View>
            ) : (
              locations.map((loc) => (
                <ParkingCard
                  key={loc.id}
                  loc={loc}
                  deleting={deletingId === loc.id}
                  actionsDisabled={Boolean(deletingId)}
                  onPrimary={() => openPrimary(loc)}
                  onDelete={() => confirmDelete(loc)}
                />
              ))
            )}

            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  safe: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.secondaryDeep,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  headerCopy: {
    flex: 1,
    alignItems: 'center',
  },
  headerSpacer: {
    width: 42,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  title: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.secondaryDeep,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 18,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  statPill: {
    minWidth: 72,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  addBtn: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 18,
    paddingHorizontal: 16,
  },
  addPlus: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlusText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '700',
    marginTop: -1,
  },
  addBtnText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    marginTop: 14,
    fontSize: 17,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  emptyBody: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.textMuted,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    padding: 16,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  mark: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverThumb: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
  },
  markText: {
    fontSize: 18,
    fontWeight: '800',
  },
  cardCopy: {
    flex: 1,
    paddingRight: 4,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  cardDetail: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  metaRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
  },
  pauseBadge: {
    backgroundColor: 'rgba(253,202,94,0.45)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pauseBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  noteBox: {
    marginTop: 12,
    backgroundColor: 'rgba(253,202,94,0.28)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noteLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondaryDeep,
    marginBottom: 3,
  },
  noteBody: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondaryDeep,
  },
  cardActions: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  deleteBtn: {
    minHeight: 44,
    minWidth: 78,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.12)',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  deleteBtnText: {
    color: colors.error,
    fontSize: 14,
    fontWeight: '700',
  },
  dimmed: {
    opacity: 0.7,
  },
  error: {
    marginTop: 8,
    backgroundColor: colors.errorSoft,
    color: colors.secondaryDeep,
    padding: 12,
    borderRadius: 12,
    overflow: 'hidden',
    fontSize: 13,
    lineHeight: 18,
  },
});
