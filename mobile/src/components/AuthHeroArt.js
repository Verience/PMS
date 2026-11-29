import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { DecorMark } from './DecorMark';
import { BrandMark } from './BrandMark';

const easeInOut = Easing.inOut(Easing.sin);

/**
 * Minimal welcome hero: brand mark + one accent star.
 */
export function AuthHeroArt({ reduceMotion = false }) {
  const bob = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withTiming(1, { duration: 2800, easing: easeInOut }),
      -1,
      true,
    );
  }, [bob, reduceMotion]);

  const markStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(bob.value, [0, 1], [0, -6]) }],
  }));

  return (
    <View
      style={{
        width: 200,
        height: 180,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ position: 'absolute', top: 12, right: 18 }}>
        <DecorMark kind="star" width={22} height={22} opacity={0.75} />
      </View>
      <Animated.View style={markStyle}>
        <BrandMark size={112} tone="onDark" />
      </Animated.View>
    </View>
  );
}
