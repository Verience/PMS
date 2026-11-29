import { Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors';

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  editable = true,
  maxLength,
  autoComplete,
  autoCapitalize = 'sentences',
  secureTextEntry,
  hint,
  inputStyle,
  labelStyle,
  containerStyle,
}) {
  return (
    <View style={[{ gap: 7 }, containerStyle]}>
      <Text
        style={[{
          fontSize: 13,
          fontWeight: '600',
          color: colors.secondaryDeep,
        }, labelStyle]}
      >
        {label}
      </Text>
      {hint ? (
        <Text style={{ fontSize: 12, lineHeight: 16, color: colors.textMuted, marginTop: -2 }}>
          {hint}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType}
        editable={editable}
        maxLength={maxLength}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        secureTextEntry={secureTextEntry}
        style={[{
          borderWidth: 1,
          borderColor: 'rgba(14,59,53,0.12)',
          backgroundColor: colors.white,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 13,
          fontSize: 15,
          color: colors.secondaryDeep,
        }, inputStyle]}
      />
    </View>
  );
}
