import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
  getOwnerProfile,
  ApiError,
} from '../api';
import { useAuth } from '../auth/AuthContext';
import { BrandMark } from '../components/BrandMark';
import { EmptyStateArt } from '../components/EmptyStateArt';
import { AssetIcon } from '../components/AssetIcon';
import { colors } from '../theme/colors';

const heroParking = require('../assets/decor/states/find-parking-anywhere.png');
const ctaWhitePin = require('../assets/logo/no-bg-main-icon.png');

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

function formatDisplayName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

function StatusChip({ status }) {
  const meta = STATUS_META[status] || STATUS_META.draft;
  return (
    <View style={[styles.chip, { backgroundColor: meta.bg }]}>
      <Text style={[styles.chipText, { color: meta.fg }]}>{meta.label}</Text>
    </View>
  );
}

function StatCell({ value, label, icon }) {
  return (
    <View style={styles.statCell}>
      <View style={styles.statIconWrap}>
        <AssetIcon name={icon} size={18} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function StatusStatCard({ value, label, icon, tone }) {
  return (
    <View
      style={[
        styles.statusCard,
        tone === 'review'
          ? styles.statusCardReview
          : tone === 'draft'
            ? styles.statusCardDraft
            : null,
      ]}
    >
      <StatCell value={value} label={label} icon={icon} />
    </View>
  );
}

function ShortcutTile({ title, subtitle, icon, onPress, disabled }) {
  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[styles.shortcutTile, disabled ? styles.dimmed : null]}
    >
      <View style={styles.shortcutIconWrap}>
        <AssetIcon name={icon} size={22} />
      </View>
      <Text style={styles.shortcutTitle}>{title}</Text>
      <Text style={styles.shortcutSubtitle}>{subtitle}</Text>
      <Text style={styles.shortcutArrow}>›</Text>
    </TouchableOpacity>
  );
}

function LocationRow({ location, onPress }) {
  const title = location.name || 'Untitled draft';
  const placeSource = (location.addressLine1 || title || 'P').trim();
  const placeInitial = placeSource.charAt(0).toUpperCase() || 'P';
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
      <View style={styles.locationInner}>
        <View style={styles.locationThumb}>
          <Text style={styles.locationThumbText}>{placeInitial}</Text>
        </View>
        <View style={styles.locationMain}>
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
          {location.status === 'draft' ||
          location.status === 'rejected' ||
          location.status === 'need_more_documents' ||
          location.status === 'active' ||
          location.status === 'approved' ? (
            <View style={styles.continuePill}>
              <Text style={styles.continuePillText}>
                {location.status === 'draft'
                  ? 'Continue setup'
                  : location.status === 'active' || location.status === 'approved'
                    ? 'Manage'
                    : 'Fix and resubmit'}
              </Text>
              <Text style={styles.continuePillArrow}>→</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [locations, setLocations] = useState([]);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [parkingResult, profileResult] = await Promise.all([
        listParkingLocations(),
        getOwnerProfile().catch(() => null),
      ]);
      setLocations(parkingResult.data?.locations || []);
      setAvatarUrl(profileResult?.data?.profile?.avatarUrl || null);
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
  const ownerName = (user?.displayName || '').trim();
  const firstName = formatDisplayName(ownerName.split(/\s+/)[0] || '');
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
    if (
      loc.status === 'draft' ||
      loc.status === 'rejected' ||
      loc.status === 'need_more_documents'
    ) {
      navigation.navigate('ParkingOnboarding', { id: loc.id });
      return;
    }
    if (loc.status === 'active' || loc.status === 'approved') {
      navigation.navigate('ManageParking', { id: loc.id });
      return;
    }
    navigation.navigate('ParkingList');
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <LinearGradient
        colors={['#EAF6F0', colors.surface, colors.surface]}
        locations={[0, 0.28, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.headerRow}>
          <BrandMark variant="wordmark" size={30} />
          <View style={styles.headerActions}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Alerts')}
              accessibilityRole="button"
              accessibilityLabel="Alerts"
              style={styles.bellBtn}
            >
              <AssetIcon name="bell" size={20} />
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Account')}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              style={styles.avatarBtn}
            >
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{initial}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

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
            <Animated.View entering={FadeIn.duration(280)} style={styles.heroRow}>
              <View style={styles.heroCopy}>
                <Text style={styles.greeting}>
                  {firstName ? `${greeting}, ${firstName}` : greeting}
                </Text>
                <Text style={styles.welcomeTitle}>Your Parking Hub</Text>
              </View>
              <Image
                source={heroParking}
                style={styles.heroImage}
                resizeMode="cover"
              />
            </Animated.View>

            {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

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
                  Tap to open the list and read the review note
                </Text>
              </TouchableOpacity>
            ) : null}

            <Animated.View
              entering={FadeInDown.duration(340)}
              style={styles.statsRow}
            >
              <StatusStatCard value={stats.live} label="Live" icon="live" tone="live" />
              <StatusStatCard
                value={stats.review}
                label="In review"
                icon="review"
                tone="review"
              />
              <StatusStatCard
                value={stats.draft}
                label="Drafts"
                icon="addParking"
                tone="draft"
              />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(40).duration(360)}>
              <LinearGradient
                colors={['#145C4F', colors.secondary, '#062820']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaCard}
              >
                <View style={styles.ctaCopy}>
                  <Text style={styles.ctaTitle}>
                    {hasLocations
                      ? 'Manage parkings'
                      : 'List your first parking'}
                  </Text>
                  <Text style={styles.ctaSubtitle}>
                    {hasLocations
                      ? `${locations.length} location${locations.length === 1 ? '' : 's'} · open full list`
                      : '5-step onboarding · Submit when ready'}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={
                      hasLocations
                        ? () => navigation.navigate('ParkingList')
                        : startOnboarding
                    }
                    disabled={creating}
                    style={[styles.ctaButton, creating ? styles.dimmed : null]}
                  >
                    {creating ? (
                      <ActivityIndicator color={colors.secondary} />
                    ) : (
                      <>
                        <Text style={styles.ctaButtonText}>
                          {hasLocations ? 'Open list' : 'Get started'}
                        </Text>
                        <Text style={styles.ctaButtonArrow}>→</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.ctaArt}>
                  <View style={styles.ctaGlowOuter} />
                  <View style={styles.ctaGlowInner} />
                  <Image
                    source={ctaWhitePin}
                    style={styles.ctaPin}
                    resizeMode="contain"
                  />
                </View>
              </LinearGradient>
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(80).duration(360)}
              style={styles.shortcutRow}
            >
              <ShortcutTile
                title="Bookings"
                subtitle="Driver requests"
                icon="bookings"
                onPress={() => navigation.navigate('Bookings')}
              />
              <ShortcutTile
                title="Add parking"
                subtitle="New location"
                icon="addParking"
                onPress={startOnboarding}
                disabled={creating}
              />
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(120).duration(380)}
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
  headerRow: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellBtn: {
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
  avatarBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 42,
    height: 42,
  },
  avatarText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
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
    paddingHorizontal: 20,
    paddingBottom: 108,
  },
  heroRow: {
    marginTop: 4,
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroCopy: {
    flex: 1,
    paddingRight: 4,
  },
  greeting: {
    color: colors.secondaryDeep,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  welcomeTitle: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.2,
    lineHeight: 28,
  },
  heroImage: {
    width: 104,
    height: 104,
    borderRadius: 26,
    backgroundColor: colors.surfaceMuted,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 6,
    shadowColor: colors.secondaryDeep,
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  statusCardReview: {
    backgroundColor: 'rgba(253,202,94,0.24)',
  },
  statusCardDraft: {
    backgroundColor: 'rgba(135,141,149,0.12)',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondaryDeep,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
  },
  ctaCard: {
    marginTop: 14,
    borderRadius: 24,
    paddingVertical: 20,
    paddingLeft: 20,
    paddingRight: 12,
    minHeight: 148,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  ctaCopy: {
    flex: 1,
    paddingRight: 8,
    zIndex: 2,
  },
  ctaTitle: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  ctaSubtitle: {
    marginTop: 7,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    lineHeight: 18,
  },
  ctaButton: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctaButtonText: {
    color: colors.secondaryDeep,
    fontSize: 14,
    fontWeight: '700',
  },
  ctaButtonArrow: {
    color: colors.secondaryDeep,
    fontSize: 15,
    fontWeight: '700',
  },
  ctaArt: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaGlowOuter: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(52,177,127,0.28)',
  },
  ctaGlowInner: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  ctaPin: {
    width: 72,
    height: 72,
    zIndex: 1,
  },
  shortcutRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 12,
  },
  shortcutTile: {
    flex: 1,
    minHeight: 118,
    borderRadius: 20,
    backgroundColor: colors.white,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 14,
    shadowColor: colors.secondaryDeep,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  shortcutIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  shortcutTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  shortcutSubtitle: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
    paddingRight: 18,
  },
  shortcutArrow: {
    position: 'absolute',
    right: 12,
    top: 16,
    fontSize: 22,
    color: colors.secondary,
    fontWeight: '500',
  },
  section: {
    marginTop: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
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
    borderRadius: 22,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    shadowColor: colors.secondaryDeep,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  emptyTitle: {
    marginTop: 8,
    fontSize: 17,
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
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 10,
    shadowColor: colors.secondaryDeep,
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  locationInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  locationThumb: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationThumbText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.secondary,
  },
  locationMain: {
    flex: 1,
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
