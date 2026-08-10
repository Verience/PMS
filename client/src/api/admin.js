import { apiGet, apiPost } from './client';

export function listAdminParkingLocations(status = 'under_review', options = {}) {
  const q = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiGet(`/admin/parking/locations${q}`, options);
}

export function getAdminParkingLocation(id, options = {}) {
  return apiGet(`/admin/parking/locations/${id}`, options);
}

export function approveAdminParkingLocation(id, options = {}) {
  return apiPost(`/admin/parking/locations/${id}/approve`, {}, options);
}

export function rejectAdminParkingLocation(id, reason, options = {}) {
  return apiPost(
    `/admin/parking/locations/${id}/reject`,
    { reason },
    options,
  );
}
