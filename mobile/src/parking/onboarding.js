export const ONBOARDING_STEPS = [
  { key: 'welcome', label: 'Welcome', index: 0 },
  { key: 'basics', label: 'Basics', index: 1 },
  { key: 'location', label: 'Location', index: 2 },
  { key: 'space', label: 'Space', index: 3 },
  { key: 'pricing', label: 'Pricing', index: 4 },
  { key: 'review', label: 'Review', index: 5 },
];

export const LOCATION_TYPES = [
  { value: 'commercial', label: 'Commercial' },
  { value: 'residential', label: 'Residential' },
  { value: 'mixed', label: 'Mixed use' },
  { value: 'other', label: 'Other' },
];

export const VEHICLE_OPTIONS = [
  { value: 'bike', label: 'Bike' },
  { value: 'car', label: 'Car' },
  { value: 'suv', label: 'SUV' },
  { value: 'commercial', label: 'Commercial' },
];

export function createEmptyVehicleCounts() {
  return VEHICLE_OPTIONS.reduce((acc, option) => {
    acc[option.value] = 0;
    return acc;
  }, {});
}

export function deriveVehicleCounts(vehicleTypes, capacity) {
  const counts = createEmptyVehicleCounts();
  const selected = Array.isArray(vehicleTypes)
    ? vehicleTypes.filter((value) => counts[value] !== undefined)
    : [];
  if (!selected.length) {
    return counts;
  }

  const totalCapacity = Number(capacity);
  if (!Number.isFinite(totalCapacity) || totalCapacity <= 0) {
    selected.forEach((value) => {
      counts[value] = 1;
    });
    return counts;
  }

  const wholeCapacity = Math.max(1, Math.floor(totalCapacity));
  const base = Math.floor(wholeCapacity / selected.length);
  const remainder = wholeCapacity % selected.length;

  selected.forEach((value, index) => {
    counts[value] = base + (index < remainder ? 1 : 0);
  });

  if (selected.every((value) => counts[value] === 0)) {
    counts[selected[0]] = wholeCapacity;
  }

  return counts;
}

export function vehicleTypesFromCounts(vehicleCounts) {
  return VEHICLE_OPTIONS.filter((option) => Number(vehicleCounts?.[option.value] || 0) > 0)
    .map((option) => option.value);
}

export function vehicleCapacityFromCounts(vehicleCounts) {
  return VEHICLE_OPTIONS.reduce(
    (total, option) => total + Math.max(0, Number(vehicleCounts?.[option.value] || 0)),
    0,
  );
}

export function emptyParkingForm() {
  return {
    name: '',
    locationType: '',
    addressLine1: '',
    landmark: '',
    latitude: '',
    longitude: '',
    capacity: '',
    covered: false,
    vehicleTypes: [],
    vehicleCounts: createEmptyVehicleCounts(),
    priceHourly: '',
    priceDaily: '',
    openTime: '08:00',
    closeTime: '22:00',
  };
}

export function locationToForm(location) {
  return {
    name: location?.name || '',
    locationType: location?.locationType || '',
    addressLine1: location?.addressLine1 || '',
    landmark: location?.landmark || '',
    latitude:
      location?.latitude !== null && location?.latitude !== undefined
        ? String(location.latitude)
        : '',
    longitude:
      location?.longitude !== null && location?.longitude !== undefined
        ? String(location.longitude)
        : '',
    capacity:
      location?.capacity !== null && location?.capacity !== undefined
        ? String(location.capacity)
        : '',
    covered: Boolean(location?.covered),
    vehicleTypes: Array.isArray(location?.vehicleTypes)
      ? [...location.vehicleTypes]
      : [],
    vehicleCounts: deriveVehicleCounts(location?.vehicleTypes, location?.capacity),
    priceHourly:
      location?.priceHourly !== null && location?.priceHourly !== undefined
        ? String(location.priceHourly)
        : '',
    priceDaily:
      location?.priceDaily !== null && location?.priceDaily !== undefined
        ? String(location.priceDaily)
        : '',
    openTime: location?.openTime || '08:00',
    closeTime: location?.closeTime || '22:00',
  };
}

export function buildStepPayload(form, nextStepIndex) {
  const numOrNull = (v) => {
    if (v === '' || v === null || v === undefined) {
      return null;
    }
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  return {
    name: form.name,
    locationType: form.locationType || null,
    addressLine1: form.addressLine1,
    landmark: form.landmark,
    latitude: numOrNull(form.latitude),
    longitude: numOrNull(form.longitude),
    capacity: numOrNull(form.capacity),
    covered: Boolean(form.covered),
    vehicleTypes: form.vehicleTypes,
    priceHourly: numOrNull(form.priceHourly),
    priceDaily: numOrNull(form.priceDaily),
    openTime: form.openTime || null,
    closeTime: form.closeTime || null,
    onboardingStep: nextStepIndex,
  };
}
