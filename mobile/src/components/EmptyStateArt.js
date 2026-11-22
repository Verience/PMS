import { View } from 'react-native';
import { DecorMark } from './DecorMark';
import { DecorWave } from './DecorWave';
import { BrandMark } from './BrandMark';

/**
 * Empty / welcome illustration from transparent SVGs only
 * (no PNG plates with white/gray backgrounds).
 */
export function EmptyStateArt({ size = 'md' }) {
  const wide = size === 'lg';
  const box = wide ? 240 : 200;
  const mark = wide ? 88 : 72;

  return (
    <View
      style={{
        width: box,
        height: box * 0.85,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <View style={{ position: 'absolute', left: 0, top: 20, opacity: 0.85 }}>
        <DecorMark kind="illusOne" width={wide ? 140 : 120} height={90} opacity={0.7} />
      </View>
      <View style={{ position: 'absolute', right: 4, bottom: 16, opacity: 0.8 }}>
        <DecorMark kind="illusTwo" width={wide ? 110 : 96} height={90} opacity={0.65} />
      </View>
      <View style={{ position: 'absolute', top: 10, right: 28 }}>
        <DecorMark kind="star" width={22} height={22} opacity={0.85} />
      </View>
      <View style={{ position: 'absolute', left: 24, bottom: 36 }}>
        <DecorMark kind="oneCircle" width={28} height={28} opacity={0.65} />
      </View>
      <View style={{ position: 'absolute', bottom: 22 }}>
        <DecorWave kind="light" width={wide ? 150 : 120} height={16} opacity={0.45} />
      </View>
      <BrandMark size={mark} />
    </View>
  );
}
