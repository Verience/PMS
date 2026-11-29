import { useCallback, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getOwnerProfile } from '../api';
import { useAuth } from '../auth/AuthContext';
import { ScreenChrome } from '../components/ScreenChrome';
import {
  nameInitials,
  profileStatusLabel,
} from '../profile/personName';
import { colors } from '../theme/colors';

function SettingsRow({ title, subtitle, onPress, danger }) {
  const interactive = Boolean(onPress);
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={!interactive}
      style={styles.row}
    >
      <View style={styles.rowCopy}>
        <Text style={[styles.rowTitle, danger && styles.rowTitleDanger]}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {interactive ? <Text style={styles.chevron}>›</Text> : null}
    </TouchableOpacity>
  );
}

export function SettingsScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getOwnerProfile()
        .then((result) => {
          if (active) setProfile(result.data?.profile || null);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const name =
    (profile?.fullName || user?.displayName || '').trim() || 'Add your name';
  const phone = profile?.phone || user?.phone || 'Owner account';
  const status = profile?.profileStatus || 'draft';

  return (
    <ScreenChrome title="Profile" subtitle="Your account on PARKAR">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          {profile?.avatarUrl ? (
            <Image
              source={{ uri: profile.avatarUrl }}
              style={styles.avatarImage}
            />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{nameInitials(name)}</Text>
            </View>
          )}
          <Text style={styles.heroName}>{name}</Text>
          <Text style={styles.heroPhone}>{phone}</Text>
          <View style={styles.statusChip}>
            <Text style={styles.statusText}>{profileStatusLabel(status)}</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Account</Text>
        <View style={styles.group}>
          <SettingsRow
            title="Edit profile"
            subtitle="Name, email, business, and address"
            onPress={() =>
              navigation.getParent()?.navigate('Profile') ??
              navigation.navigate('Profile')
            }
          />
          <View style={styles.divider} />
          <SettingsRow title="Mobile number" subtitle={phone} />
          <View style={styles.divider} />
          <SettingsRow
            title="Application status"
            subtitle={profileStatusLabel(status)}
          />
        </View>

        <Text style={styles.sectionLabel}>Session</Text>
        <View style={styles.group}>
          <SettingsRow
            title="Sign out"
            subtitle="End this session on this device"
            danger
            onPress={() => signOut()}
          />
        </View>

        <Text style={styles.version}>PARKAR owner companion · v1.0.0</Text>
      </ScrollView>
    </ScreenChrome>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 120 },
  hero: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    paddingVertical: 28,
    paddingHorizontal: 18,
    marginBottom: 22,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.surfaceMuted,
    marginBottom: 14,
  },
  avatarText: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '800',
  },
  heroName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.secondaryDeep,
    textAlign: 'center',
  },
  heroPhone: {
    marginTop: 4,
    fontSize: 14,
    color: colors.textMuted,
  },
  statusChip: {
    marginTop: 12,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
  },
  sectionLabel: {
    marginBottom: 8,
    marginTop: 4,
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  group: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    marginBottom: 18,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(14,59,53,0.08)',
    marginLeft: 16,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowCopy: { flex: 1 },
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
  chevron: {
    fontSize: 22,
    fontWeight: '500',
    color: colors.primary,
    marginTop: -2,
  },
  version: {
    marginTop: 4,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
