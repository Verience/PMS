/**
 * Normalize a local image URI + safe multipart filename/mime.
 * @param {string} localUri
 * @param {string} [fallbackName]
 */
export function imageUploadMeta(localUri, fallbackName = 'photo.jpg') {
  const uri = String(localUri || '').trim();
  if (!uri) {
    throw new Error('No image selected.');
  }

  const rawName = decodeURIComponent(uri.split('?')[0].split('#')[0].split('/').pop() || '');
  const cleaned = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const hasExt = /\.(jpe?g|png|webp|heic|heif)$/i.test(cleaned);
  const name = hasExt ? cleaned : fallbackName;
  const lower = name.toLowerCase();

  let mimeType = 'image/jpeg';
  if (lower.endsWith('.png')) mimeType = 'image/png';
  else if (lower.endsWith('.webp')) mimeType = 'image/webp';
  else if (lower.endsWith('.heic') || lower.endsWith('.heif')) mimeType = 'image/heic';

  return { uri, name, mimeType };
}
