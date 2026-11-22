import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { requestOtp, verifyOtp, ApiError } from '../api';
import { useAuth } from '../auth/AuthContext';
import { AuthAtmosphere } from '../components/AuthAtmosphere';
import { AuthHeroArt } from '../components/AuthHeroArt';
import { BrandMark } from '../components/BrandMark';
import { colors } from '../theme/colors';

const C = colors;
const easeOut = Easing.out(Easing.cubic);

/** Keep sheet usable from small phones (~640) to tall devices. */
function useResponsiveAuthSheet(keyboardHeight, insets) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const screenHeight = Dimensions.get('screen').height;

  // Android `resize` may already shrink the window — don't double-lift.
  const windowAlreadyResized =
    Platform.OS === 'android' && screenHeight - windowHeight > 80;
  const lift = windowAlreadyResized ? 0 : keyboardHeight;

  const isCompact = windowHeight < 720;
  const isNarrow = windowWidth < 380;
  const horizontalPad = Math.max(20, Math.min(28, Math.round(windowWidth * 0.06)));

  const topReserve =
    lift > 0
      ? Math.max(insets.top + 8, Math.round(windowHeight * 0.03))
      : Math.max(Math.round(windowHeight * 0.16), insets.top + 72);

  const available = Math.max(240, windowHeight - lift - topReserve);
  const targetRatio = lift > 0 ? 0.98 : isCompact ? 0.78 : 0.7;
  const sheetHeight = Math.min(
    available,
    Math.max(Math.round(windowHeight * (isCompact ? 0.58 : 0.52)), Math.round(available * targetRatio)),
  );

  return {
    windowHeight,
    windowWidth,
    lift,
    sheetHeight,
    isCompact,
    isNarrow,
    horizontalPad,
    sheetOffscreen: windowHeight,
  };
}

function GradientButton({ label, onPress, busy, disabled }) {
  const scale = useSharedValue(1);
  const isDisabled = busy || disabled;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={() => {
        if (!isDisabled) scale.value = withSpring(0.97, { damping: 18 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14 });
      }}
      accessibilityRole="button"
    >
      <Animated.View style={[{ borderRadius: 28, overflow: 'hidden' }, animStyle]}>
        <LinearGradient
          colors={[C.primary, C.secondary]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{
            minHeight: 56,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 20,
            opacity: isDisabled ? 0.75 : 1,
          }}
        >
          {busy ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <Text style={{ color: C.white, fontSize: 16, fontWeight: '700' }}>
              {label}
            </Text>
          )}
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

function SoftButton({ label, onPress }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.97, { damping: 18 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14 });
      }}
      accessibilityRole="button"
    >
      <Animated.View
        style={[
          {
            minHeight: 56,
            borderRadius: 28,
            backgroundColor: C.white,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: C.secondaryDeep,
            shadowOpacity: 0.12,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 8 },
            elevation: 4,
          },
          animStyle,
        ]}
      >
        <Text style={{ color: C.secondaryDeep, fontSize: 16, fontWeight: '700' }}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function LoginScreen() {
  const { completeLogin } = useAuth();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const [phase, setPhase] = useState('welcome'); // welcome | auth
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('phone'); // phone | otp
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const layout = useResponsiveAuthSheet(keyboardHeight, insets);
  const sheetOffscreen = useSharedValue(layout.sheetOffscreen);

  const sheet = useSharedValue(0);
  const hero = useSharedValue(1);

  useEffect(() => {
    sheetOffscreen.value = layout.sheetOffscreen;
  }, [layout.sheetOffscreen, sheetOffscreen]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const onHide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, []);

  useEffect(() => {
    const open = phase === 'auth';
    if (reduceMotion) {
      sheet.value = open ? 1 : 0;
      hero.value = open ? (keyboardHeight > 0 ? 0.12 : 0.3) : 1;
      return;
    }
    sheet.value = withTiming(open ? 1 : 0, {
      duration: open ? 480 : 360,
      easing: easeOut,
    });
    hero.value = withTiming(open ? (keyboardHeight > 0 ? 0.1 : 0.26) : 1, {
      duration: open ? 420 : 360,
      easing: easeOut,
    });
  }, [hero, keyboardHeight, phase, reduceMotion, sheet]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(sheet.value, [0, 1], [sheetOffscreen.value, 0]),
      },
    ],
    opacity: interpolate(sheet.value, [0, 0.15, 1], [0, 1, 1]),
  }));

  const heroStyle = useAnimatedStyle(() => ({
    opacity: hero.value,
    transform: [
      { translateY: interpolate(hero.value, [0.1, 1], [-12, 0]) },
      { scale: interpolate(hero.value, [0.1, 1], [0.97, 1]) },
    ],
  }));

  const sheetBottom = layout.lift > 0 ? layout.lift : 0;
  const contentPadBottom = useMemo(() => {
    if (layout.lift > 0) return 16;
    return 20 + insets.bottom;
  }, [insets.bottom, layout.lift]);

  function focusField() {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
  }

  async function handleRequestOtp() {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const result = await requestOtp(phone.trim());
      setStep('otp');
      setInfo(
        `Code sent to ${result.data?.phone || phone}. Dev: check server log or use DEV_OTP_FIXED.`,
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not request a code.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    setBusy(true);
    setError(null);
    try {
      const result = await verifyOtp(phone.trim(), code.trim());
      await completeLogin(
        result.data?.user || null,
        result.data?.sessionToken || null,
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not verify the code.',
      );
    } finally {
      setBusy(false);
    }
  }

  function openAuth() {
    setPhase('auth');
  }

  function backToWelcome() {
    Keyboard.dismiss();
    setKeyboardHeight(0);
    setPhase('welcome');
    setStep('phone');
    setCode('');
    setError(null);
    setInfo(null);
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.secondaryDeep }}>
      <StatusBar style="light" />
      <AuthAtmosphere />

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Animated.View
          style={[
            {
              flex: 1,
              paddingHorizontal: layout.horizontalPad,
              paddingTop: 12,
              paddingBottom: insets.bottom + 8,
            },
            heroStyle,
          ]}
        >
          <Animated.View
            entering={reduceMotion ? undefined : FadeInDown.duration(520).delay(80)}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ marginRight: 10 }}>
              <BrandMark size={layout.isNarrow ? 36 : 42} tone="onDark" />
            </View>
            <View>
              <Text
                style={{
                  color: C.white,
                  fontSize: layout.isNarrow ? 18 : 20,
                  fontWeight: '700',
                  letterSpacing: 1.2,
                }}
              >
                PARKAR
              </Text>
              <Text
                style={{
                  marginTop: 2,
                  color: 'rgba(246,246,245,0.7)',
                  fontSize: 11,
                  fontWeight: '600',
                  letterSpacing: 1.6,
                  textTransform: 'uppercase',
                }}
              >
                Owner portal
              </Text>
            </View>
          </Animated.View>

          <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 16 }}>
            <Animated.Text
              entering={reduceMotion ? undefined : FadeInUp.duration(560).delay(160)}
              style={{
                color: C.white,
                fontSize: layout.isCompact ? 32 : 40,
                fontWeight: '800',
                letterSpacing: -0.5,
                lineHeight: layout.isCompact ? 38 : 46,
              }}
            >
              Welcome
            </Animated.Text>
            <Animated.Text
              entering={reduceMotion ? undefined : FadeInUp.duration(560).delay(220)}
              style={{
                marginTop: 10,
                color: 'rgba(246,246,245,0.78)',
                fontSize: layout.isNarrow ? 14 : 16,
                lineHeight: 24,
                maxWidth: Math.min(300, layout.windowWidth - layout.horizontalPad * 2),
              }}
            >
              Never search for parking again. New or returning owners sign in with mobile OTP.
            </Animated.Text>

            {phase === 'welcome' && !layout.isCompact ? (
              <Animated.View
                entering={reduceMotion ? undefined : FadeIn.duration(700).delay(280)}
                style={{
                  marginTop: 24,
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 160,
                }}
              >
                <AuthHeroArt reduceMotion={reduceMotion} />
              </Animated.View>
            ) : null}
          </View>

          {phase === 'welcome' ? (
            <Animated.View
              entering={reduceMotion ? undefined : FadeInUp.duration(480).delay(360)}
              style={{ paddingBottom: 4 }}
            >
              <SoftButton label="Get started" onPress={openAuth} />
              <Text
                style={{
                  marginTop: 14,
                  textAlign: 'center',
                  color: 'rgba(246,246,245,0.65)',
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                One flow for new and existing owners
              </Text>
            </Animated.View>
          ) : (
            <View style={{ height: 8 }} />
          )}
        </Animated.View>

        <Animated.View
          pointerEvents={phase === 'auth' ? 'auto' : 'none'}
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: sheetBottom,
              height: layout.sheetHeight,
              maxHeight: layout.windowHeight - (layout.lift > 0 ? layout.lift : 0) - 8,
              backgroundColor: C.white,
              borderTopLeftRadius: layout.isNarrow ? 28 : 36,
              borderTopRightRadius: layout.isNarrow ? 28 : 36,
              shadowColor: C.secondaryDeep,
              shadowOpacity: 0.2,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: -8 },
              elevation: 12,
              overflow: 'hidden',
            },
            sheetStyle,
          ]}
        >
          <View
            style={{
              alignSelf: 'center',
              marginTop: 10,
              width: 42,
              height: 4,
              borderRadius: 2,
              backgroundColor: 'rgba(135,141,149,0.35)',
            }}
          />

          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: layout.horizontalPad,
              paddingTop: 12,
              paddingBottom: contentPadBottom,
              flexGrow: 1,
            }}
          >
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                backToWelcome();
              }}
              hitSlop={10}
              accessibilityRole="button"
              style={{ alignSelf: 'flex-start', marginBottom: 18 }}
            >
              <Text
                style={{
                  color: C.textMuted,
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                ← Back
              </Text>
            </Pressable>

            <Text
              style={{
                fontSize: 28,
                lineHeight: 36,
                fontWeight: '800',
                color: C.secondaryDeep,
                includeFontPadding: false,
              }}
            >
              {step === 'phone' ? 'Sign in' : 'Verify code'}
            </Text>
            <Text
              style={{
                marginTop: 8,
                marginBottom: 22,
                fontSize: 15,
                lineHeight: 22,
                color: C.textMuted,
              }}
            >
              {step === 'phone'
                ? 'Enter your mobile number to receive a one-time password.'
                : `Enter the 6-digit code sent to ${phone.trim() || 'your number'}.`}
            </Text>

            <Text
              style={{
                marginBottom: 8,
                fontSize: 13,
                fontWeight: '600',
                color: C.secondary,
              }}
            >
              {step === 'phone' ? 'Mobile number' : 'OTP code'}
            </Text>

            {step === 'phone' ? (
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="+9198XXXXXXXX"
                placeholderTextColor={C.textMuted}
                keyboardType="phone-pad"
                autoComplete="tel"
                editable={!busy}
                onFocus={focusField}
                style={{
                  borderWidth: 1,
                  borderColor: 'rgba(135,141,149,0.35)',
                  backgroundColor: C.surface,
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                  fontSize: 16,
                  color: C.secondaryDeep,
                  marginBottom: 18,
                }}
              />
            ) : (
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="6-digit code"
                placeholderTextColor={C.textMuted}
                keyboardType="number-pad"
                maxLength={6}
                autoComplete="one-time-code"
                editable={!busy}
                onFocus={focusField}
                style={{
                  borderWidth: 1,
                  borderColor: 'rgba(135,141,149,0.35)',
                  backgroundColor: C.surface,
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                  fontSize: 16,
                  letterSpacing: 4,
                  color: C.secondaryDeep,
                  marginBottom: 18,
                }}
              />
            )}

            <GradientButton
              label={step === 'phone' ? 'Continue' : 'Sign in'}
              busy={busy}
              onPress={step === 'phone' ? handleRequestOtp : handleVerifyOtp}
            />

            {step === 'otp' ? (
              <Pressable
                disabled={busy}
                onPress={() => {
                  setStep('phone');
                  setCode('');
                  setError(null);
                  setInfo(null);
                }}
                style={{
                  marginTop: 14,
                  minHeight: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    color: C.secondary,
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  Change number
                </Text>
              </Pressable>
            ) : null}

            {info ? (
              <Text
                style={{
                  marginTop: 16,
                  fontSize: 13,
                  lineHeight: 18,
                  color: C.textMuted,
                }}
              >
                {info}
              </Text>
            ) : null}
            {error ? (
              <Text
                accessibilityRole="alert"
                style={{
                  marginTop: 16,
                  fontSize: 13,
                  lineHeight: 18,
                  color: C.secondaryDeep,
                  backgroundColor: C.errorSoft,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 12,
                  overflow: 'hidden',
                }}
              >
                {error}
              </Text>
            ) : null}

            <Text
              style={{
                marginTop: 28,
                textAlign: 'center',
                fontSize: 12,
                color: C.textMuted,
                lineHeight: 18,
              }}
            >
              New or returning owner — same OTP login as the web portal.
            </Text>
          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}
