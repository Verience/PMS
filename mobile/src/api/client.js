import {
  uploadAsync,
  FileSystemUploadType,
} from 'expo-file-system/legacy';
import { ApiError } from './errors';
import { getSessionToken } from '../auth/session';
import { resolveApiBaseUrl } from './baseUrl';
import { imageUploadMeta } from '../media/imageMeta';

function getBaseUrl() {
  try {
    return resolveApiBaseUrl();
  } catch (cause) {
    throw new ApiError(
      cause instanceof Error ? cause.message : 'API base URL is not configured.',
      { code: 'CONFIG_ERROR', cause },
    );
  }
}

function createRequestId() {
  return `req_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

/**
 * Low-level request helper. Understands PARKAR success/error envelopes.
 * Uses Bearer token from SecureStore (cookies are unreliable on native).
 *
 * @param {string} path
 * @param {{ method?: string, body?: unknown, headers?: Record<string, string>, signal?: AbortSignal }} [options]
 */
export async function apiRequest(path, options = {}) {
  const baseUrl = getBaseUrl();
  const method = (options.method || 'GET').toUpperCase();
  const requestId = createRequestId();
  const token = await getSessionToken();

  const headers = {
    Accept: 'application/json',
    'X-Request-Id': requestId,
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  /** @type {RequestInit} */
  const init = {
    method,
    headers,
    signal: options.signal,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }

  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  let response;
  try {
    response = await fetch(url, init);
  } catch (cause) {
    throw new ApiError(
      `Could not reach the API at ${baseUrl}. Start PMS server on port 3000 (HOST=0.0.0.0), keep this app on the same Wi‑Fi, then restart Expo with -c.`,
      { code: 'NETWORK_ERROR', requestId, cause },
    );
  }

  const responseRequestId =
    response.headers.get('X-Request-Id') || requestId;

  let payload;
  try {
    payload = await response.json();
  } catch (cause) {
    throw new ApiError('API returned a non-JSON response.', {
      code: 'INVALID_RESPONSE',
      status: response.status,
      requestId: responseRequestId,
      cause,
    });
  }

  if (payload && payload.success === true) {
    return {
      data: payload.data,
      message: payload.message || 'OK',
      requestId: payload.requestId || responseRequestId,
    };
  }

  if (payload && payload.success === false && payload.error) {
    throw new ApiError(payload.error.message || 'Request failed.', {
      code: payload.error.code || 'API_ERROR',
      status: response.status,
      requestId: payload.error.requestId || responseRequestId,
    });
  }

  throw new ApiError('Unexpected API response shape.', {
    code: 'INVALID_RESPONSE',
    status: response.status,
    requestId: responseRequestId,
  });
}

export function apiGet(path, options = {}) {
  return apiRequest(path, { ...options, method: 'GET' });
}

export function apiPost(path, body, options = {}) {
  return apiRequest(path, { ...options, method: 'POST', body });
}

export function apiPatch(path, body, options = {}) {
  return apiRequest(path, { ...options, method: 'PATCH', body });
}

export function apiDelete(path, options = {}) {
  return apiRequest(path, { ...options, method: 'DELETE' });
}

/**
 * Multipart image upload via Expo FileSystem (more reliable than FormData+fetch on Android).
 * @param {string} path
 * @param {string} localUri
 * @param {{ method?: string, fieldName?: string, fileName?: string }} [options]
 */
export async function apiUpload(path, localUri, options = {}) {
  const baseUrl = getBaseUrl();
  const method = (options.method || 'POST').toUpperCase();
  const fieldName = options.fieldName || 'image';
  const requestId = createRequestId();
  const token = await getSessionToken();
  const meta = imageUploadMeta(localUri, options.fileName || 'photo.jpg');

  const headers = {
    Accept: 'application/json',
    'X-Request-Id': requestId,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  let result;
  try {
    result = await uploadAsync(url, meta.uri, {
      httpMethod: method,
      uploadType: FileSystemUploadType.MULTIPART,
      fieldName,
      mimeType: meta.mimeType,
      parameters: {},
      headers,
    });
  } catch (cause) {
    throw new ApiError(
      `Could not reach the API at ${baseUrl}. Start PMS server on port 3000 (HOST=0.0.0.0), keep this app on the same Wi‑Fi, then restart Expo with -c.`,
      { code: 'NETWORK_ERROR', requestId, cause },
    );
  }

  const responseRequestId =
    (result.headers && (result.headers['X-Request-Id'] || result.headers['x-request-id'])) ||
    requestId;

  let payload;
  try {
    payload = JSON.parse(result.body || '');
  } catch (cause) {
    throw new ApiError('API returned a non-JSON response.', {
      code: 'INVALID_RESPONSE',
      status: result.status,
      requestId: responseRequestId,
      cause,
    });
  }

  if (payload && payload.success === true) {
    return {
      data: payload.data,
      message: payload.message || 'OK',
      requestId: payload.requestId || responseRequestId,
    };
  }

  if (payload && payload.success === false && payload.error) {
    throw new ApiError(payload.error.message || 'Request failed.', {
      code: payload.error.code || 'API_ERROR',
      status: result.status,
      requestId: payload.error.requestId || responseRequestId,
    });
  }

  throw new ApiError('Unexpected API response shape.', {
    code: 'INVALID_RESPONSE',
    status: result.status,
    requestId: responseRequestId,
  });
}
