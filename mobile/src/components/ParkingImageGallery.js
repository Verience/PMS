import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  uploadParkingImage,
  setParkingCoverImage,
  deleteParkingImage,
  ApiError,
} from '../api';
import { ImageSourceSheet } from './ImageSourceSheet';
import { pickImageFromSource } from '../media/pickImage';
import { colors } from '../theme/colors';

export function ParkingImageGallery({
  locationId,
  images = [],
  onChange,
  editable = true,
}) {
  const [busy, setBusy] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [error, setError] = useState(null);

  async function refreshFromUpload(result) {
    const image = result.data?.image;
    if (!image) return;
    onChange?.([...(images || []), image]);
  }

  function handleAdd() {
    if (!locationId || busy) return;
    setError(null);
    setSourceOpen(true);
  }

  async function handleSource(source) {
    setSourceOpen(false);
    if (!locationId || busy) return;
    setError(null);
    const uri = await pickImageFromSource(source, {
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!uri) {
      return;
    }
    setBusy(true);
    try {
      const result = await uploadParkingImage(locationId, uri);
      await refreshFromUpload(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not upload photo.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCover(imageId) {
    if (!locationId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await setParkingCoverImage(locationId, imageId);
      onChange?.(
        (images || []).map((img) => ({
          ...img,
          isCover: img.id === imageId,
        })),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not set cover.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(imageId) {
    if (!locationId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteParkingImage(locationId, imageId);
      const next = (images || []).filter((img) => img.id !== imageId);
      if (next.length && !next.some((img) => img.isCover)) {
        next[0] = { ...next[0], isCover: true };
      }
      onChange?.(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete photo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.title}>Photos</Text>
        <Text style={styles.hint}>Up to 8. First becomes the cover.</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {(images || []).map((img) => (
          <View key={img.id} style={styles.card}>
            <Image source={{ uri: img.publicUrl }} style={styles.thumb} />
            {img.isCover ? (
              <View style={styles.coverBadge}>
                <Text style={styles.coverText}>Cover</Text>
              </View>
            ) : null}
            {editable ? (
              <View style={styles.cardActions}>
                {!img.isCover ? (
                  <TouchableOpacity
                    disabled={busy}
                    onPress={() => handleCover(img.id)}
                  >
                    <Text style={styles.link}>Cover</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  disabled={busy}
                  onPress={() => handleDelete(img.id)}
                >
                  <Text style={styles.delete}>Delete</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        ))}

        {editable && (images?.length || 0) < 8 ? (
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={busy}
            onPress={handleAdd}
            style={styles.addCard}
          >
            {busy ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Text style={styles.addPlus}>+</Text>
                <Text style={styles.addLabel}>Add photo</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ImageSourceSheet
        visible={sourceOpen}
        title="Parking photo"
        onClose={() => setSourceOpen(false)}
        onSelect={handleSource}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  header: { gap: 2 },
  title: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.secondary,
  },
  hint: { fontSize: 12, color: colors.textMuted },
  row: { gap: 10, paddingVertical: 2 },
  card: {
    width: 112,
  },
  thumb: {
    width: 112,
    height: 84,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
  },
  coverBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: colors.secondary,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  coverText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
  cardActions: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  link: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  delete: { fontSize: 12, fontWeight: '700', color: colors.error },
  addCard: {
    width: 112,
    height: 84,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(14,59,53,0.25)',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addPlus: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.primary,
  },
  addLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
  },
  error: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.secondaryDeep,
    backgroundColor: colors.errorSoft,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
});
