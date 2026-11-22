import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../theme/colors';

/**
 * Quiet page chrome for secondary tabs.
 * Brand lives on Home; here we keep a clean title strip only.
 */
export function ScreenChrome({ title, subtitle, children, right }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar style="light" />
      <View style={{ backgroundColor: colors.secondary }}>
        <SafeAreaView edges={['top']}>
          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: 14,
              paddingBottom: subtitle ? 18 : 16,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text
                style={{
                  color: colors.white,
                  fontSize: 22,
                  fontWeight: '700',
                  letterSpacing: -0.3,
                }}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={{
                    marginTop: 4,
                    color: 'rgba(246,246,245,0.68)',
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
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
