import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { getOwnerProfile, updateOwnerProfile, ApiError } from '../api';
import { useAuth } from '../auth/AuthContext';
import { BrandMark } from '../components/BrandMark';
import { PrimaryButton } from '../components/PrimaryButton';
import { normalizePersonName, personNameError } from '../profile/personName';
import { colors } from '../theme/colors';

export function NameSetupScreen() {
  const { user, updateUser, signOut } = useAuth();
  const [name, setName] = useState('');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getOwnerProfile()
      .then((result) => {
        const existing = normalizePersonName(result.data?.profile?.fullName);
        if (cancelled) return;
        if (existing && !personNameError(existing)) {
          updateUser({ displayName: existing });
          updateOwnerProfile({ fullName: existing }).catch(() => {});
          return;
        }
        setChecking(false);
      })
      .catch(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [updateUser]);

  async function handleContinue() {
    const cleaned = normalizePersonName(name);
    const problem = personNameError(cleaned);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const result = await updateOwnerProfile({ fullName: cleaned });
      const saved = normalizePersonName(result.data?.profile?.fullName) || cleaned;
      updateUser({ displayName: saved });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your name.');
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <StatusBar style="dark" />
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={{ color: colors.textMuted }}>Checking your account…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 18 }}>
            <BrandMark variant="wordmark" size={34} />

            <Text
              style={{
                marginTop: 36,
                fontSize: 32,
                lineHeight: 38,
                fontWeight: '800',
                color: colors.secondaryDeep,
                letterSpacing: -0.4,
              }}
            >
              What is your name?
            </Text>
            <Text
              style={{
                marginTop: 10,
                fontSize: 15,
                lineHeight: 22,
                color: colors.textMuted,
              }}
            >
              PARKAR shows this name to admins when you submit a parking for review.
              You can change it later in Profile.
            </Text>
            {user?.phone ? (
              <Text
                style={{
                  marginTop: 14,
                  fontSize: 13,
                  fontWeight: '600',
                  color: colors.secondary,
                }}
              >
                Signed in as {user.phone}
              </Text>
            ) : null}

            <Text
              style={{
                marginTop: 28,
                marginBottom: 8,
                fontSize: 13,
                fontWeight: '600',
                color: colors.secondaryDeep,
              }}
            >
              Full name
            </Text>
            <TextInput
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (error) setError(null);
              }}
              placeholder="e.g. Ayesha Khan"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              autoComplete="name"
              editable={!busy}
              maxLength={120}
              style={{
                borderWidth: 1,
                borderColor: 'rgba(14,59,53,0.14)',
                backgroundColor: colors.white,
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 16,
                fontSize: 16,
                color: colors.secondaryDeep,
                marginBottom: 18,
              }}
            />

            <PrimaryButton
              label={busy ? 'Saving…' : 'Continue'}
              onPress={handleContinue}
              busy={busy}
            />

            {error ? (
              <Text
                accessibilityRole="alert"
                style={{
                  marginTop: 14,
                  fontSize: 13,
                  lineHeight: 18,
                  color: colors.secondaryDeep,
                  backgroundColor: colors.errorSoft,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 12,
                  overflow: 'hidden',
                }}
              >
                {error}
              </Text>
            ) : null}

            <View style={{ flex: 1 }} />

            <Pressable
              onPress={() => signOut()}
              disabled={busy}
              accessibilityRole="button"
              style={{
                minHeight: 48,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8,
              }}
            >
              <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: '600' }}>
                Use a different number
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
