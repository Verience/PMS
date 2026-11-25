import { View } from 'react-native';
import EmptyStateMap from '../assets/decor/states/empty-state-map.svg';

/** Empty / welcome illustration from map art only. */
export function EmptyStateArt({ size = 'md' }) {
  const wide = size === 'lg';
  const width = wide ? 300 : 268;
  const height = wide ? 155 : 138;

  return (
    <View
      style={{
        width,
        height,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <EmptyStateMap
        width={width}
        height={height}
        accessible={false}
        importantForAccessibility="no"
      />
    </View>
  );
}
