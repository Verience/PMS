import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

export async function ensureMediaLibraryPermission() {
  const current = await ImagePicker.getMediaLibraryPermissionsAsync();
  if (current.granted) return true;
  const asked = await ImagePicker.requestMediaLibraryPermissionsAsync();
  return Boolean(asked.granted);
}

export async function ensureCameraPermission() {
  const current = await ImagePicker.getCameraPermissionsAsync();
  if (current.granted) return true;
  const asked = await ImagePicker.requestCameraPermissionsAsync();
  return Boolean(asked.granted);
}

/**
 * @param {{ allowsEditing?: boolean, aspect?: [number, number], quality?: number }} [options]
 * @returns {Promise<string|null>}
 */
export async function pickImageFromLibrary(options = {}) {
  const allowed = await ensureMediaLibraryPermission();
  if (!allowed) {
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: options.allowsEditing !== false,
    aspect: options.aspect || [1, 1],
    quality: options.quality ?? 0.85,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }
  return result.assets[0].uri || null;
}

/**
 * @param {{ allowsEditing?: boolean, aspect?: [number, number], quality?: number }} [options]
 * @returns {Promise<string|null>}
 */
export async function takePhotoWithCamera(options = {}) {
  const allowed = await ensureCameraPermission();
  if (!allowed) {
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: options.allowsEditing !== false,
    aspect: options.aspect || [1, 1],
    quality: options.quality ?? 0.85,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }
  return result.assets[0].uri || null;
}

/**
 * Opens system Files / Drive picker for image files.
 * @returns {Promise<string|null>}
 */
export async function pickImageFromFiles() {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['image/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  const asset = result.assets[0];
  const mime = (asset.mimeType || '').toLowerCase();
  if (mime && !mime.startsWith('image/')) {
    return null;
  }
  return asset.uri || null;
}

/**
 * Resolve a uri from a sheet source id.
 * @param {'camera'|'gallery'|'files'} source
 * @param {{ allowsEditing?: boolean, aspect?: [number, number], quality?: number }} [options]
 * @returns {Promise<string|null>}
 */
export async function pickImageFromSource(source, options = {}) {
  if (source === 'camera') {
    return takePhotoWithCamera(options);
  }
  if (source === 'gallery') {
    return pickImageFromLibrary(options);
  }
  if (source === 'files') {
    return pickImageFromFiles();
  }
  return null;
}
