import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors } from '../theme/colors';

const SOURCES = [
  { id: 'camera', label: 'Camera', hint: 'Take a new photo' },
  { id: 'gallery', label: 'Gallery', hint: 'Choose from your photos' },
  { id: 'files', label: 'Drive / Files', hint: 'Pick from Drive or files' },
];

export function ImageSourceSheet({
  visible,
  title = 'Add photo',
  onClose,
  onSelect,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>Choose a source</Text>

          <View style={styles.options}>
            {SOURCES.map((source) => (
              <TouchableOpacity
                key={source.id}
                activeOpacity={0.85}
                onPress={() => onSelect?.(source.id)}
                style={styles.option}
              >
                <View style={styles.optionCopy}>
                  <Text style={styles.optionLabel}>{source.label}</Text>
                  <Text style={styles.optionHint}>{source.hint}</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={styles.cancel}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(4, 44, 33, 0.48)',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 14,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(14, 59, 53, 0.16)',
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: -6,
  },
  options: {
    gap: 10,
  },
  option: {
    minHeight: 64,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(14, 59, 53, 0.08)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
  },
  optionHint: {
    fontSize: 13,
    color: colors.textMuted,
  },
  chevron: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.primary,
    lineHeight: 24,
  },
  cancel: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.secondary,
  },
});
