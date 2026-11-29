import { apiGet, apiPatch, apiDelete, apiUpload } from './client';

export function getOwnerProfile(options = {}) {
  return apiGet('/owners/me/profile', options);
}

export function updateOwnerProfile(profile, options = {}) {
  return apiPatch('/owners/me/profile', profile, options);
}

export function uploadOwnerAvatar(localUri, options = {}) {
  return apiUpload('/owners/me/avatar', localUri, {
    ...options,
    fileName: 'avatar.jpg',
  });
}

export function deleteOwnerAvatar(options = {}) {
  return apiDelete('/owners/me/avatar', options);
}
