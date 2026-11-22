import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
  ApiError,
} from '../api';
import { useAuth } from '../auth/AuthContext';
import { BrandMark } from '../components/BrandMark';
import { EmptyStateArt } from '../components/EmptyStateArt';
import { TabIconBookings } from '../components/TabIcons';
import { colors } from '../theme/colors';

const STATUS_META = {
  draft: { label: 'Draft', bg: 'rgba(135,141,149,0.18)', fg: colors.secondary },
  under_review: {
    label: 'In review',
    bg: 'rgba(253,202,94,0.42)',
    fg: colors.secondaryDeep,
  },
  active: { label: 'Live', bg: 'rgba(52,177,127,0.2)', fg: colors.secondary },
  approved: {
    label: 'Live',
    bg: 'rgba(52,177,127,0.2)',
    fg: colors.secondary,
  },
  rejected: {
    label: 'Rejected',
    bg: colors.errorSoft,
    fg: colors.secondaryDeep,
  },
};

function greetingForHour(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function countByStatus(locations) {
  return locations.reduce(
    (acc, loc) => {
      const key = loc.status || 'draft';
      if (key === 'active' || key === 'approved') acc.live += 1;
      else if (key === 'under_review') acc.review += 1;
      else if (key === 'draft') acc.draft += 1;
      else if (key === 'rejected') acc.rejected += 1;
      return acc;
    },
    { live: 0, review: 0, draft: 0, rejected: 0 },
  );
}

function avatarLetter(user) {
  const name = (user?.displayName || user?.display_name || '').trim();
  if (name) return name.charAt(0).toUpperCase();
  return 'P';
}

function StatusChip({ status }) {
  const meta = STATUS_META[status] || STATUS_META.draft;
  return (
    <View style={[styles.chip, { backgroundColor: meta.bg }]}>
      <Text style={[styles.chipText, { color: meta.fg }]}>{meta.label}</Text>
    </View>
  );
}

function StatCell({ value, label }) {
  return (
    <View style={styles.statCell}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ShortcutTile({ title, subtitle, accent, onPress, disabled, leading }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[
        styles.shortcutTile,
        accent ? styles.shortcutTileAccent : styles.shortcutTilePlain,
        disabled ? styles.dimmed : null,
      ]}
    >
      {leading ? <View style={styles.shortcutLeading}>{leading}</View> : null}
      <View style={styles.shortcutCopy}>
        <Text style={styles.shortcutTitle}>{title}</Text>
        <Text style={styles.shortcutSubtitle}>{subtitle}</Text>
      </View>
      <Text style={[styles.shortcutArrow, accent && styles.shortcutArrowAccent]}>
        →
      </Text>
    </TouchableOpacity>
  );
}

function LocationRow({ location, onPress }) {
  const title = location.name || 'Untitled draft';
  const detail =
    location.status === 'draft'
      ? `Step ${location.onboardingStep ?? 0} of 5`
      : location.status === 'rejected' && location.reviewNote
        ? location.reviewNote
        : location.addressLine1 ||
          String(location.status || '').replace(/_/g, ' ');

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      accessibilityRole="button"
      style={styles.locationRow}
    >
      <View style={styles.locationTop}>
        <View style={styles.locationCopy}>
          <Text numberOfLines={1} style={styles.locationTitle}>
            {title}
          </Text>
          <Text numberOfLines={2} style={styles.locationDetail}>
            {detail}
          </Text>
        </View>
        <StatusChip status={location.status} />
      </View>
      {location.status === 'draft' ? (
        <View style={styles.continuePill}>
          <Text style={styles.continuePillText}>Continue setup</Text>
          <Text style={styles.continuePillArrow}>→</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

export function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await listParkingLocations();
      setLocations(result.data?.locations || []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load dashboard.',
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

  const stats = useMemo(() => countByStatus(locations), [locations]);
  const recent = useMemo(() => locations.slice(0, 4), [locations]);
  const greeting = greetingForHour(new Date().getHours());
  const initial = avatarLetter(user);
  const hasLocations = locations.length > 0;

  async function startOnboarding() {
    setCreating(true);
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
      setCreating(false);
    }
  }

  function openLocation(loc) {
    if (loc.status === 'draft') {
      navigation.navigate('ParkingOnboarding', { id: loc.id });
      return;
    }
    navigation.navigate('ParkingList');
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <View style={styles.headerBand}>
        <SafeAreaView edges={['top']}>
          <View style={styles.headerRow}>
            <View style={styles.brandRow}>
              <View style={styles.brandMarkWrap}>
                <BrandMark size={32} tone="onDark" />
              </View>
              <Text style={styles.brandWord}>PARKAR</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Profile')}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              style={styles.avatarBtn}
            >
              <Text style={styles.avatarText}>{initial}</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      <View style={styles.body}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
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
            <View style={styles.welcomeBand}>
              <Animated.View entering={FadeIn.duration(280)}>
                <Text style={styles.greeting}>{greeting}</Text>
                <Text style={styles.welcomeTitle}>Your parking hub</Text>
                <Text style={styles.welcomePhone}>
                  {user?.phone || 'Owner account'}
                </Text>
              </Animated.View>
            </View>

            <View style={styles.content}>
              {error ? (
                <Text style={styles.errorBanner}>{error}</Text>
              ) : null}

              {stats.rejected > 0 ? (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate('ParkingList')}
                  style={styles.attentionBanner}
                >
                  <Text style={styles.attentionTitle}>
                    {stats.rejected} location
                    {stats.rejected === 1 ? '' : 's'} need attention
                  </Text>
                  <Text style={styles.attentionBody}>
                    Tap to open the list and read the review note →
                  </Text>
                </TouchableOpacity>
              ) : null}

              <Animated.View entering={FadeInDown.duration(360)} style={styles.statsCard}>
                <StatCell value={stats.live} label="Live" />
                <View style={styles.statDivider} />
                <StatCell value={stats.review} label="In review" />
                <View style={styles.statDivider} />
                <StatCell value={stats.draft} label="Drafts" />
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(50).duration(380)}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={
                    hasLocations
                      ? () => navigation.navigate('ParkingList')
                      : startOnboarding
                  }
                  disabled={creating}
                  accessibilityRole="button"
                  style={creating ? styles.dimmed : null}
                >
                  <LinearGradient
                    colors={['#3FBF8A', colors.primary, '#1F7A5A']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.primaryCta}
                  >
                    {creating ? (
                      <ActivityIndicator color={colors.white} />
                    ) : (
                      <View style={styles.primaryCtaInner}>
                        <View style={styles.primaryCtaCopy}>
                          <Text style={styles.primaryCtaTitle}>
                            {hasLocations
                              ? 'Manage parkings'
                              : 'List your first parking'}
                          </Text>
                          <Text style={styles.primaryCtaSubtitle}>
                            {hasLocations
                              ? `${locations.length} location${locations.length === 1 ? '' : 's'} · open full list`
                              : '5-step onboarding · submit when ready'}
                          </Text>
                        </View>
                        <View style={styles.primaryCtaChevron}>
                          <Text style={styles.primaryCtaChevronText}>→</Text>
                        </View>
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              <Animated.View
                entering={FadeInDown.delay(90).duration(380)}
                style={styles.shortcutRow}
              >
                <ShortcutTile
                  title="Bookings"
                  subtitle="Driver requests"
                  leading={<TabIconBookings color={colors.secondary} size={20} />}
                  onPress={() => navigation.navigate('Bookings')}
                />
                <ShortcutTile
                  title="Add parking"
                  subtitle="New location"
                  accent
                  onPress={startOnboarding}
                  disabled={creating}
                />
              </Animated.View>

              <Animated.View
                entering={FadeInDown.delay(130).duration(400)}
                style={styles.section}
              >
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    {hasLocations ? 'Recent locations' : 'Get started'}
                  </Text>
                  {hasLocations ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => navigation.navigate('ParkingList')}
                      hitSlop={8}
                    >
                      <Text style={styles.seeAll}>See all</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {!hasLocations ? (
                  <View style={styles.emptyCard}>
                    <EmptyStateArt size="md" />
                    <Text style={styles.emptyTitle}>No parkings yet</Text>
                    <Text style={styles.emptyBody}>
                      Add basics, pin a location, set capacity and pricing, then
                      submit for PARKAR review.
                    </Text>
                  </View>
                ) : (
                  recent.map((loc) => (
                    <LocationRow
                      key={loc.id}
                      location={loc}
                      onPress={() => openLocation(loc)}
                    />
                  ))
                )}
              </Animated.View>
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  headerBand: {
    backgroundColor: colors.secondary,
  },
  headerRow: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandMarkWrap: {
    marginRight: 10,
  },
  brandWord: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(246,246,245,0.28)',
  },
  avatarText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  body: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  welcomeBand: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 20,
    paddingBottom: 34,
  },
  greeting: {
    color: 'rgba(246,246,245,0.72)',
    fontSize: 14,
    fontWeight: '500',
  },
  welcomeTitle: {
    marginTop: 6,
    color: colors.white,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  welcomePhone: {
    marginTop: 8,
    color: 'rgba(246,246,245,0.62)',
    fontSize: 14,
  },
  content: {
    paddingHorizontal: 20,
    marginTop: -18,
  },
  statsCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(135,141,149,0.14)',
    paddingVertical: 16,
    paddingHorizontal: 8,
    flexDirection: 'row',
    shadowColor: colors.secondaryDeep,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondaryDeep,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    marginTop: 5,
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(135,141,149,0.35)',
    marginVertical: 8,
  },
  primaryCta: {
    marginTop: 14,
    borderRadius: 18,
    minHeight: 74,
    paddingVertical: 16,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  primaryCtaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  primaryCtaCopy: {
    flex: 1,
  },
  primaryCtaTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  primaryCtaSubtitle: {
    marginTop: 5,
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    lineHeight: 18,
  },
  primaryCtaChevron: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaChevronText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  shortcutRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 10,
  },
  shortcutTile: {
    flex: 1,
    minHeight: 76,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shortcutTilePlain: {
    backgroundColor: colors.white,
    borderColor: 'rgba(135,141,149,0.2)',
  },
  shortcutTileAccent: {
    backgroundColor: colors.surfaceMuted,
    borderColor: 'rgba(52,177,127,0.32)',
  },
  shortcutLeading: {
    width: 28,
    alignItems: 'center',
  },
  shortcutCopy: {
    flex: 1,
  },
  shortcutTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  shortcutSubtitle: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
  },
  shortcutArrow: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.secondary,
  },
  shortcutArrowAccent: {
    color: colors.primary,
  },
  section: {
    marginTop: 26,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(135,141,149,0.18)',
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondaryDeep,
    textAlign: 'center',
  },
  emptyBody: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    textAlign: 'center',
    maxWidth: 280,
  },
  locationRow: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(135,141,149,0.18)',
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 10,
  },
  locationTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  locationCopy: {
    flex: 1,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  locationDetail: {
    marginTop: 5,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  continuePill: {
    marginTop: 12,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(52,177,127,0.14)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  continuePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
  },
  continuePillArrow: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  errorBanner: {
    marginBottom: 12,
    backgroundColor: colors.errorSoft,
    color: colors.secondaryDeep,
    padding: 12,
    borderRadius: 12,
    overflow: 'hidden',
    fontSize: 13,
    lineHeight: 18,
  },
  attentionBanner: {
    marginBottom: 12,
    backgroundColor: colors.errorSoft,
    borderRadius: 14,
    padding: 14,
  },
  attentionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  attentionBody: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 17,
    color: colors.secondary,
  },
  dimmed: {
    opacity: 0.75,
  },
});
