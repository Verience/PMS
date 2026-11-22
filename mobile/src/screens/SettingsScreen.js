import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { ScreenChrome } from '../components/ScreenChrome';
import { TabIconProfile } from '../components/TabIcons';
import { colors } from '../theme/colors';

function SettingsRow({ title, subtitle, onPress, danger, leading, badge }) {
  const interactive = Boolean(onPress);
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={!interactive}
      style={[styles.row, !interactive && styles.rowMuted]}
    >
      {leading ? <View style={styles.rowLeading}>{leading}</View> : null}
      <View style={styles.rowCopy}>
        <View style={styles.rowTitleRow}>
          <Text style={[styles.rowTitle, danger && styles.rowTitleDanger]}>
            {title}
          </Text>
          {badge ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {interactive ? <Text style={styles.chevron}>→</Text> : null}
    </TouchableOpacity>
  );
}

export function SettingsScreen({ navigation }) {
  const { user, signOut } = useAuth();

  return (
    <ScreenChrome title="Settings" subtitle="Account and app preferences">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.accountCard}>
          <Text style={styles.accountLabel}>Signed in as</Text>
          <Text style={styles.accountPhone}>
            {user?.phone || 'Owner account'}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>Account</Text>
        <SettingsRow
          title="Owner profile"
          subtitle="Business and contact details"
          leading={<TabIconProfile color={colors.secondary} size={20} />}
          onPress={() => navigation.navigate('Profile')}
        />

        <Text style={styles.sectionLabel}>Preferences</Text>
        <SettingsRow
          title="Notifications"
          subtitle="Push and SMS preferences"
          badge="Soon"
        />
        <SettingsRow
          title="Parking defaults"
          subtitle="Capacity and pricing defaults"
          badge="Soon"
        />

        <Text style={styles.sectionLabel}>Session</Text>
        <SettingsRow
          title="Sign out"
          subtitle="End this session on this device"
          danger
          onPress={() => signOut()}
        />

        <Text style={styles.version}>PARKAR owner companion · v1.0.0</Text>
      </ScrollView>
    </ScreenChrome>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 32 },
  accountCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 16,
    padding: 16,
    marginBottom: 22,
  },
  accountLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  accountPhone: {
    marginTop: 4,
    fontSize: 17,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  sectionLabel: {
    marginBottom: 8,
    marginTop: 4,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  row: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(135,141,149,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowMuted: {
    opacity: 0.92,
  },
  rowLeading: {
    width: 28,
    alignItems: 'center',
  },
  rowCopy: { flex: 1 },
  rowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  rowTitleDanger: {
    color: colors.error,
  },
  rowSubtitle: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  badge: {
    backgroundColor: 'rgba(52,177,127,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.secondary,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  chevron: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  version: {
    marginTop: 16,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
