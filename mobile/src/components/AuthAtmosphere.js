import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';

/**
 * Solid auth backdrop — calm secondary green, no mesh / busy decor.
 */
export function AuthAtmosphere() {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.secondaryDeep }]}
    />
  );
}
