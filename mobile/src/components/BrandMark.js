import { Image, View } from 'react-native';
import { colors } from '../theme/colors';

const pmsIcon = require('../assets/logo/Pms_Icon.png');

/**
 * PARKAR brand mark — official pin/"P" + home icon.
 *
 * tone:
 * - onDark  → crisp plate on deep-green chrome (headers, splash, welcome)
 * - onLight → same mark for light / empty surfaces
 */
export function BrandMark({
  size = 40,
  opacity = 1,
  tone = 'onLight',
  style,
}) {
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
            shadowColor: colors.secondaryDeep,
            shadowOpacity: 0.2,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 2 },
            elevation: 2,
          },
          style,
        ]}
        accessible={false}
        importantForAccessibility="no"
      >
        <Image
          source={pmsIcon}
          style={{ width: size, height: size }}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <Image
      source={pmsIcon}
      style={[{ width: size, height: size, borderRadius: radius, opacity }, style]}
      resizeMode="contain"
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
