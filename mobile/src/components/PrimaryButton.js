import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';

export function PrimaryButton({
  label,
  onPress,
  busy = false,
  disabled = false,
}) {
  const isDisabled = busy || disabled;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      style={{
        minHeight: 54,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#34B17F',
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
        opacity: isDisabled ? 0.75 : 1,
      }}
    >
      {busy ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 16,
            fontWeight: '700',
          }}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}
