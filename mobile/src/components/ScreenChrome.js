import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AssetIcon } from './AssetIcon';
import { colors } from '../theme/colors';

/**
 * Light page chrome for secondary tabs (matches home mock).
 */
export function ScreenChrome({ title, subtitle, children, right, onBack }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: subtitle ? 14 : 12,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{
                marginRight: 10,
                marginTop: 2,
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AssetIcon
                name="arrow"
                size={18}
                color={colors.secondaryDeep}
                style={{ transform: [{ scaleX: -1 }] }}
              />
            </Pressable>
          ) : null}
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text
              style={{
                color: colors.secondaryDeep,
                fontSize: 26,
                fontWeight: '700',
                letterSpacing: -0.4,
              }}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text
                style={{
                  marginTop: 4,
                  color: colors.textMuted,
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          {right || null}
        </View>
      </SafeAreaView>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
