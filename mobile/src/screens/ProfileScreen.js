import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  getOwnerProfile,
  updateOwnerProfile,
  uploadOwnerAvatar,
  deleteOwnerAvatar,
  ApiError,
} from '../api';
import { useAuth } from '../auth/AuthContext';
import { Field } from '../components/Field';
import { ImageSourceSheet } from '../components/ImageSourceSheet';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenChrome } from '../components/ScreenChrome';
import { pickImageFromSource } from '../media/pickImage';
import {
  nameInitials,
  normalizePersonName,
  personNameError,
  profileStatusLabel,
} from '../profile/personName';
import { colors } from '../theme/colors';

const EMPTY = {
  fullName: '',
  email: '',
  businessName: '',
  businessType: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
};

function profileToForm(profile) {
  return {
    fullName: profile?.fullName || '',
    email: profile?.email || '',
    businessName: profile?.businessName || '',
    businessType: profile?.businessType || '',
    addressLine1: profile?.addressLine1 || '',
    addressLine2: profile?.addressLine2 || '',
    city: profile?.city || '',
    state: profile?.state || '',
    pincode: profile?.pincode || '',
  };
}

function statusColors(status) {
  if (status === 'verified') {
    return { bg: 'rgba(52,177,127,0.18)', fg: colors.secondary };
  }
  if (status === 'under_review' || status === 'need_more_documents') {
    return { bg: 'rgba(253,202,94,0.5)', fg: colors.secondaryDeep };
  }
  if (status === 'rejected' || status === 'suspended') {
    return { bg: colors.errorSoft, fg: colors.secondaryDeep };
  }
  return { bg: 'rgba(135,141,149,0.16)', fg: colors.secondary };
}

function Section({ title, hint, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

export function ProfileScreen({ navigation }) {
  const { updateUser } = useAuth();
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('draft');
  const [reviewNote, setReviewNote] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getOwnerProfile({ signal: controller.signal })
      .then((result) => {
        const profile = result.data?.profile;
        setPhone(profile?.phone || '');
        setStatus(profile?.profileStatus || 'draft');
        setReviewNote(profile?.reviewNote || null);
        setAvatarUrl(profile?.avatarUrl || null);
        setForm(profileToForm(profile));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') {
          return;
        }
        setError(
          err instanceof ApiError ? err.message : 'Could not load profile.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (message) setMessage(null);
  }

  function handlePickAvatar() {
    if (avatarBusy || saving) return;
    setError(null);
    setSourceOpen(true);
  }

  async function handleAvatarSource(source) {
    setSourceOpen(false);
    setError(null);
    const uri = await pickImageFromSource(source, {
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!uri) {
      return;
    }
    setAvatarBusy(true);
    try {
      const result = await uploadOwnerAvatar(uri);
      const profile = result.data?.profile;
      setAvatarUrl(profile?.avatarUrl || null);
      setMessage('Profile photo updated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not upload photo.');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarBusy(true);
    setError(null);
    try {
      const result = await deleteOwnerAvatar();
      setAvatarUrl(result.data?.profile?.avatarUrl || null);
      setMessage('Profile photo removed.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove photo.');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleSave() {
    const cleanedName = normalizePersonName(form.fullName);
    const nameProblem = personNameError(cleanedName);
    if (nameProblem) {
      setError(nameProblem);
      setMessage(null);
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const result = await updateOwnerProfile({
        ...form,
        fullName: cleanedName,
      });
      const profile = result.data?.profile;
      setPhone(profile?.phone || phone);
      setStatus(profile?.profileStatus || status);
      setReviewNote(profile?.reviewNote || null);
      setForm(profileToForm(profile));
      updateUser({ displayName: profile?.fullName || cleanedName });
      setMessage('Profile saved. Admins will see this name on your reviews.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not save profile.',
      );
    } finally {
      setSaving(false);
    }
  }

  const tone = statusColors(status);
  const shownName = normalizePersonName(form.fullName) || 'Your name';

  if (loading) {
    return (
      <ScreenChrome
        title="Edit profile"
        subtitle="Name, business, and address"
        onBack={() => navigation.goBack()}
      >
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={{ color: colors.textMuted }}>Loading profile…</Text>
        </View>
      </ScreenChrome>
    );
  }

  return (
    <ScreenChrome
      title="Edit profile"
      subtitle="Name, business, and address"
      onBack={() => navigation.goBack()}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={avatarBusy || saving}
              onPress={handlePickAvatar}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
            >
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {nameInitials(form.fullName)}
                  </Text>
                </View>
              )}
              <Text style={styles.avatarAction}>
                {avatarBusy ? 'Uploading…' : 'Change photo'}
              </Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName} numberOfLines={2}>
                {shownName}
              </Text>
              <Text style={styles.heroPhone}>{phone || 'No phone on file'}</Text>
              <View style={[styles.statusChip, { backgroundColor: tone.bg }]}>
                <Text style={[styles.statusText, { color: tone.fg }]}>
                  {profileStatusLabel(status)}
                </Text>
              </View>
              {avatarUrl ? (
                <TouchableOpacity
                  disabled={avatarBusy || saving}
                  onPress={handleRemoveAvatar}
                  style={{ marginTop: 8 }}
                >
                  <Text style={styles.removePhoto}>Remove photo</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {reviewNote ? (
            <View style={styles.note}>
              <Text style={styles.noteLabel}>Review note</Text>
              <Text style={styles.noteBody}>{reviewNote}</Text>
            </View>
          ) : null}

          <Section
            title="Personal"
            hint="This name is what admins see on parking review requests."
          >
            <Field
              label="Full name"
              hint="Required. You can update it any time."
              value={form.fullName}
              onChangeText={(value) => updateField('fullName', value)}
              placeholder="Your full name"
              autoCapitalize="words"
              autoComplete="name"
              maxLength={120}
              editable={!saving}
            />
            <Field
              label="Email"
              value={form.email}
              onChangeText={(value) => updateField('email', value)}
              placeholder="name@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              editable={!saving}
            />
            <View style={styles.locked}>
              <Text style={styles.lockedLabel}>Mobile number</Text>
              <Text style={styles.lockedValue}>{phone || '—'}</Text>
              <Text style={styles.lockedHint}>
                This is the number you sign in with.
              </Text>
            </View>
          </Section>

          <Section title="Business" hint="Optional details for your owner application.">
            <Field
              label="Business name"
              value={form.businessName}
              onChangeText={(value) => updateField('businessName', value)}
              placeholder="Business or property name"
              editable={!saving}
            />
            <Field
              label="Business type"
              value={form.businessType}
              onChangeText={(value) => updateField('businessType', value)}
              placeholder="Mall, hotel, residential…"
              editable={!saving}
            />
          </Section>

          <Section title="Address">
            <Field
              label="Address line 1"
              value={form.addressLine1}
              onChangeText={(value) => updateField('addressLine1', value)}
              placeholder="Street and building"
              editable={!saving}
            />
            <Field
              label="Address line 2"
              value={form.addressLine2}
              onChangeText={(value) => updateField('addressLine2', value)}
              placeholder="Area or landmark"
              editable={!saving}
            />
            <Field
              label="City"
              value={form.city}
              onChangeText={(value) => updateField('city', value)}
              editable={!saving}
            />
            <Field
              label="State"
              value={form.state}
              onChangeText={(value) => updateField('state', value)}
              editable={!saving}
            />
            <Field
              label="Pincode"
              value={form.pincode}
              onChangeText={(value) => updateField('pincode', value)}
              keyboardType="number-pad"
              maxLength={10}
              editable={!saving}
            />
          </Section>

          <PrimaryButton
            label={saving ? 'Saving…' : 'Save profile'}
            onPress={handleSave}
            busy={saving}
          />

          {message ? <Text style={styles.success}>{message}</Text> : null}
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <ImageSourceSheet
        visible={sourceOpen}
        title="Profile photo"
        onClose={() => setSourceOpen(false)}
        onSelect={handleAvatarSource}
      />
    </ScreenChrome>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 48,
    gap: 18,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    padding: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surfaceMuted,
  },
  avatarText: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
  },
  avatarAction: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
  },
  removePhoto: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.error,
  },
  heroName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  heroPhone: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textMuted,
  },
  statusChip: {
    alignSelf: 'flex-start',
    marginTop: 8,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  note: {
    backgroundColor: 'rgba(253,202,94,0.35)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noteLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondaryDeep,
    marginBottom: 4,
  },
  noteBody: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondaryDeep,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.secondary,
  },
  sectionHint: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    padding: 14,
    gap: 14,
  },
  locked: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  lockedLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondaryDeep,
  },
  lockedValue: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: '700',
    color: colors.secondary,
  },
  lockedHint: {
    marginTop: 4,
    fontSize: 12,
    color: colors.textMuted,
  },
  success: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
  },
  error: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondaryDeep,
    backgroundColor: colors.errorSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
});
