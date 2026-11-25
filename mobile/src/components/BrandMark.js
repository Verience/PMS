import { Image, Text, View } from 'react-native';
import { colors } from '../theme/colors';

const markIcon = require('../assets/logo/no-bg-green-icon.png');

/**
 * PARKAR brand mark from `src/assets/logo`.
 * - tone onDark/onLight → green pin
 * - variant="wordmark" → green pin plus PARKAR
 */
export function BrandMark({
  size = 40,
  opacity = 1,
  tone = 'onLight',
  variant = 'mark',
  style,
}) {
  if (variant === 'wordmark') {
    return (
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            opacity,
          },
          style,
        ]}
        accessible={false}
        importantForAccessibility="no"
      >
        <Image
          source={markIcon}
          style={{ width: size, height: size }}
          resizeMode="contain"
        />
        <Text
          style={{
            marginLeft: 8,
            color: colors.secondaryDeep,
            fontSize: Math.max(16, Math.round(size * 0.62)),
            fontWeight: '800',
            letterSpacing: 1.1,
          }}
        >
          PARKAR
        </Text>
      </View>
    );
  }

  const radius = size * 0.22;

  if (tone === 'onDark') {
    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colors.white,
            overflow: 'hidden',
            opacity,
            alignItems: 'center',
            justifyContent: 'center',
          },
          style,
        ]}
        accessible={false}
        importantForAccessibility="no"
      >
        <Image
          source={markIcon}
          style={{ width: size * 0.92, height: size * 0.92 }}
          resizeMode="contain"
        />
      </View>
    );
  }

  return (
    <Image
      source={markIcon}
      style={[{ width: size, height: size, opacity }, style]}
      resizeMode="contain"
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
