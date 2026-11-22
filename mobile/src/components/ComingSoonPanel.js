import { Text, View } from 'react-native';
import { colors } from '../theme/colors';

export function ComingSoonPanel({ title, body, icon }) {
  return (
    <View
      style={{
        backgroundColor: colors.white,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(135,141,149,0.18)',
        paddingVertical: 32,
        paddingHorizontal: 22,
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 20,
          backgroundColor: colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        {icon || (
          <Text style={{ fontSize: 22, fontWeight: '700', color: colors.primary }}>
            ···
          </Text>
        )}
      </View>
      <View
        style={{
          backgroundColor: 'rgba(52,177,127,0.12)',
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          marginBottom: 12,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: '700',
            color: colors.secondary,
            letterSpacing: 0.4,
            textTransform: 'uppercase',
          }}
        >
          Coming soon
        </Text>
      </View>
      <Text
        style={{
          fontSize: 18,
          fontWeight: '700',
          color: colors.secondaryDeep,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          marginTop: 8,
          fontSize: 14,
          lineHeight: 21,
          color: colors.textMuted,
          textAlign: 'center',
          maxWidth: 280,
        }}
      >
        {body}
      </Text>
    </View>
  );
}
