import { apiGet, apiPost, apiPatch, apiDelete, apiUpload } from './client';

export function listParkingLocations(options = {}) {
  return apiGet('/parking/locations', options);
}

export function createParkingLocation(options = {}) {
  return apiPost('/parking/locations', {}, options);
}

export function getParkingLocation(id, options = {}) {
  return apiGet(`/parking/locations/${id}`, options);
}

export function updateParkingLocation(id, body, options = {}) {
  return apiPatch(`/parking/locations/${id}`, body, options);
}

export function updateParkingOperations(id, body, options = {}) {
  return apiPatch(`/parking/locations/${id}/operations`, body, options);
}

export function submitParkingLocation(id, options = {}) {
  return apiPost(`/parking/locations/${id}/submit`, {}, options);
}

export function deleteParkingLocation(id, options = {}) {
  return apiDelete(`/parking/locations/${id}`, options);
}

export function listParkingImages(id, options = {}) {
  return apiGet(`/parking/locations/${id}/images`, options);
}

export function uploadParkingImage(id, localUri, options = {}) {
  return apiUpload(`/parking/locations/${id}/images`, localUri, {
    ...options,
    fileName: 'space.jpg',
  });
}

export function setParkingCoverImage(id, imageId, options = {}) {
  return apiPatch(
    `/parking/locations/${id}/images/${imageId}`,
    { isCover: true },
    options,
  );
}

export function deleteParkingImage(id, imageId, options = {}) {
  return apiDelete(`/parking/locations/${id}/images/${imageId}`, options);
}
