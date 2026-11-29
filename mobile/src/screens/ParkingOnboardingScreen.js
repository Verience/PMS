import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  getParkingLocation,
  updateParkingLocation,
  submitParkingLocation,
  ApiError,
} from '../api';
import { AssetIcon } from '../components/AssetIcon';
import { Field } from '../components/Field';
import { EmptyStateArt } from '../components/EmptyStateArt';
import { ParkingImageGallery } from '../components/ParkingImageGallery';
import {
  ONBOARDING_STEPS,
  LOCATION_TYPES,
  VEHICLE_OPTIONS,
  vehicleCapacityFromCounts,
  vehicleTypesFromCounts,
  emptyParkingForm,
  locationToForm,
  buildStepPayload,
} from '../parking/onboarding';
import { colors } from '../theme/colors';

export function ParkingOnboardingScreen({ navigation, route }) {
  const id = route.params?.id;
  const [step, setStep] = useState(0);
  const [listingStatus, setListingStatus] = useState('draft');
  const [reviewNote, setReviewNote] = useState(null);
  const [images, setImages] = useState([]);
  const [form, setForm] = useState(emptyParkingForm());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!id) {
      setError('Missing parking id.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await getParkingLocation(id);
      const location = result.data?.location;
      if (!location) {
        setError('Parking not found.');
        return;
      }
      if (location.status === 'active' || location.status === 'approved') {
        navigation.replace('ManageParking', { id });
        return;
      }
      if (
        location.status !== 'draft' &&
        location.status !== 'rejected' &&
        location.status !== 'need_more_documents'
      ) {
        navigation.replace('ParkingList');
        return;
      }
      setListingStatus(location.status || 'draft');
      setReviewNote(location.reviewNote || null);
      setImages(Array.isArray(location.images) ? location.images : []);
      setForm(locationToForm(location));
      setStep(Math.min(5, Math.max(0, location.onboardingStep || 0)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load draft.');
    } finally {
      setLoading(false);
    }
  }, [id, navigation]);

  useEffect(() => {
    load();
  }, [load]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setVehicleCount(value, nextCount) {
    setForm((prev) => {
      const safeCount = Math.max(0, nextCount);
      const vehicleCounts = {
        ...prev.vehicleCounts,
        [value]: safeCount,
      };
      const vehicleTypes = vehicleTypesFromCounts(vehicleCounts);
      const capacity = String(vehicleCapacityFromCounts(vehicleCounts));
      return {
        ...prev,
        vehicleCounts,
        vehicleTypes,
        capacity,
      };
    });
  }

  async function saveAndGo(nextStep) {
    setBusy(true);
    setError(null);
    try {
      const payload = buildStepPayload(form, nextStep);
      const result = await updateParkingLocation(id, payload);
      const location = result.data?.location;
      setForm(locationToForm(location));
      setStep(nextStep);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit() {
    setBusy(true);
    setError(null);
    try {
      await updateParkingLocation(id, buildStepPayload(form, 5));
      await submitParkingLocation(id);
      navigation.replace('ParkingList');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not submit.');
      setBusy(false);
    }
  }

  const progress = ((step + 1) / ONBOARDING_STEPS.length) * 100;
  const stepMeta = ONBOARDING_STEPS[step];
  const totalCapacity = vehicleCapacityFromCounts(form.vehicleCounts);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.topBar}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('ParkingList')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.topBack}
          >
            <AssetIcon
              name="arrow"
              size={18}
              color={colors.secondaryDeep}
              style={{ transform: [{ scaleX: -1 }] }}
            />
            <Text style={styles.topBackText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.topTitle}>
            {listingStatus === 'draft' ? 'Add parking' : 'Fix listing'}
          </Text>
          <Text style={styles.topStep}>
            {step + 1}/{ONBOARDING_STEPS.length}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressCaption}>{stepMeta?.label}</Text>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {reviewNote ? (
                <View style={styles.block}>
                  <Text style={styles.h1}>Review note</Text>
                  <Text style={styles.lead}>{reviewNote}</Text>
                </View>
              ) : null}

              {step === 0 ? (
                <View style={styles.block}>
                  <Text style={styles.h1}>List your parking</Text>
                  <Text style={styles.lead}>
                    A short setup. Save anytime — nothing goes live until you
                    submit for review.
                  </Text>
                  <View style={styles.artWrap}>
                    <EmptyStateArt size="lg" />
                  </View>
                </View>
              ) : null}

              {step === 1 ? (
                <View style={styles.block}>
                  <Text style={styles.h1}>Basics</Text>
                  <Text style={styles.lead}>
                    Name and type drivers will recognize.
                  </Text>
                  <Field
                    label="Parking name"
                    value={form.name}
                    onChangeText={(v) => updateField('name', v)}
                    placeholder="e.g. Green Lane Covered Lot"
                    editable={!busy}
                    inputStyle={styles.fieldInput}
                  />
                  <Text style={styles.label}>Location type</Text>
                  <View style={styles.chips}>
                    {LOCATION_TYPES.map((t) => (
                      <Chip
                        key={t.value}
                        label={t.label}
                        active={form.locationType === t.value}
                        disabled={busy}
                        onPress={() => updateField('locationType', t.value)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {step === 2 ? (
                <View style={styles.block}>
                  <Text style={styles.h1}>Location</Text>
                  <Text style={styles.lead}>
                    Address details. Coordinates are optional for now.
                  </Text>
                  <Field
                    label="Address"
                    value={form.addressLine1}
                    onChangeText={(v) => updateField('addressLine1', v)}
                    editable={!busy}
                    inputStyle={styles.fieldInput}
                  />
                  <Field
                    label="Landmark"
                    value={form.landmark}
                    onChangeText={(v) => updateField('landmark', v)}
                    editable={!busy}
                    inputStyle={styles.fieldInput}
                  />
                  <View style={styles.twoCol}>
                    <View style={styles.col}>
                      <Field
                        label="Latitude"
                        value={form.latitude}
                        onChangeText={(v) => updateField('latitude', v)}
                        keyboardType="decimal-pad"
                        placeholder="28.61"
                        editable={!busy}
                        inputStyle={styles.fieldInput}
                      />
                    </View>
                    <View style={styles.col}>
                      <Field
                        label="Longitude"
                        value={form.longitude}
                        onChangeText={(v) => updateField('longitude', v)}
                        keyboardType="decimal-pad"
                        placeholder="77.20"
                        editable={!busy}
                        inputStyle={styles.fieldInput}
                      />
                    </View>
                  </View>
                </View>
              ) : null}

              {step === 3 ? (
                <View style={styles.block}>
                  <Text style={styles.h1}>Space</Text>
                  <Text style={styles.lead}>
                    Capacity and which vehicles you accept.
                  </Text>
                  <View style={styles.capacityCard}>
                    <Text style={styles.capacityLabel}>Total capacity</Text>
                    <Text style={styles.capacityValue}>{totalCapacity || '0'}</Text>
                    <Text style={styles.capacityHint}>
                      Total spots update automatically from vehicle quantities.
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={busy}
                    onPress={() => updateField('covered', !form.covered)}
                    style={styles.checkRow}
                  >
                    <View
                      style={[
                        styles.checkBox,
                        form.covered && styles.checkBoxOn,
                      ]}
                    >
                      {form.covered ? (
                        <Text style={styles.checkMark}>✓</Text>
                      ) : null}
                    </View>
                    <Text style={styles.checkLabel}>Covered parking</Text>
                  </TouchableOpacity>
                  <Text style={styles.label}>Vehicle types</Text>
                  <View style={styles.vehicleGrid}>
                    {VEHICLE_OPTIONS.map((opt) => (
                      <VehicleCard
                        key={opt.value}
                        label={opt.label}
                        count={Number(form.vehicleCounts?.[opt.value] || 0)}
                        disabled={busy}
                        onAdd={() => setVehicleCount(opt.value, 1)}
                        onDecrease={() =>
                          setVehicleCount(
                            opt.value,
                            Number(form.vehicleCounts?.[opt.value] || 0) - 1,
                          )
                        }
                        onIncrease={() =>
                          setVehicleCount(
                            opt.value,
                            Number(form.vehicleCounts?.[opt.value] || 0) + 1,
                          )
                        }
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {step === 4 ? (
                <View style={styles.block}>
                  <Text style={styles.h1}>Pricing & hours</Text>
                  <Text style={styles.lead}>
                    Simple rates and when you’re open.
                  </Text>
                  <View style={styles.twoCol}>
                    <View style={styles.col}>
                      <Field
                        label="Hourly (₹)"
                        value={form.priceHourly}
                        onChangeText={(v) => updateField('priceHourly', v)}
                        keyboardType="decimal-pad"
                        editable={!busy}
                        inputStyle={styles.fieldInput}
                      />
                    </View>
                    <View style={styles.col}>
                      <Field
                        label="Daily (₹)"
                        value={form.priceDaily}
                        onChangeText={(v) => updateField('priceDaily', v)}
                        keyboardType="decimal-pad"
                        editable={!busy}
                        inputStyle={styles.fieldInput}
                      />
                    </View>
                  </View>
                  <View style={styles.twoCol}>
                    <View style={styles.col}>
                      <Field
                        label="Opens"
                        value={form.openTime}
                        onChangeText={(v) => updateField('openTime', v)}
                        placeholder="08:00"
                        editable={!busy}
                        inputStyle={styles.fieldInput}
                      />
                    </View>
                    <View style={styles.col}>
                      <Field
                        label="Closes"
                        value={form.closeTime}
                        onChangeText={(v) => updateField('closeTime', v)}
                        placeholder="22:00"
                        editable={!busy}
                        inputStyle={styles.fieldInput}
                      />
                    </View>
                  </View>
                </View>
              ) : null}

              {step === 5 ? (
                <View style={styles.block}>
                  <Text style={styles.h1}>Review</Text>
                  <Text style={styles.lead}>
                    Add photos, check everything, then submit for PARKAR review.
                  </Text>
                  <ParkingImageGallery
                    locationId={id}
                    images={images}
                    onChange={setImages}
                  />
                  <View style={styles.summary}>
                    <SummaryRow label="Name" value={form.name || '—'} />
                    <SummaryRow label="Type" value={form.locationType || '—'} />
                    <SummaryRow
                      label="Address"
                      value={form.addressLine1 || '—'}
                    />
                    <SummaryRow
                      label="Landmark"
                      value={form.landmark || '—'}
                    />
                    <SummaryRow
                      label="Capacity"
                      value={form.capacity || '—'}
                    />
                    <SummaryRow
                      label="Covered"
                      value={form.covered ? 'Yes' : 'No'}
                    />
                    <SummaryRow
                      label="Vehicles"
                      value={
                        form.vehicleTypes.length
                          ? VEHICLE_OPTIONS.filter((opt) =>
                              form.vehicleTypes.includes(opt.value),
                            )
                              .map(
                                (opt) =>
                                  `${form.vehicleCounts?.[opt.value] || 0} ${opt.label}`,
                              )
                              .join(', ')
                          : '—'
                      }
                    />
                    <SummaryRow
                      label="Photos"
                      value={String(images.length)}
                    />
                    <SummaryRow
                      label="Hourly"
                      value={form.priceHourly ? `₹${form.priceHourly}` : '—'}
                    />
                    <SummaryRow
                      label="Daily"
                      value={form.priceDaily ? `₹${form.priceDaily}` : '—'}
                    />
                    <SummaryRow
                      label="Hours"
                      value={`${form.openTime || '—'} – ${form.closeTime || '—'}`}
                      last
                    />
                  </View>
                </View>
              ) : null}

              {error ? <Text style={styles.error}>{error}</Text> : null}
            </ScrollView>

            <SafeAreaView edges={['bottom']} style={styles.footer}>
              {step === 0 ? (
                <PrimaryBtn
                  label={busy ? 'Saving…' : 'Begin setup'}
                  busy={busy}
                  onPress={() => saveAndGo(1)}
                />
              ) : step === 5 ? (
                <View style={styles.footerRow}>
                  <SecondaryBtn
                    label="Back"
                    disabled={busy}
                    onPress={() => setStep(4)}
                  />
                  <View style={{ flex: 1 }}>
                    <PrimaryBtn
                      label={
                        busy
                          ? 'Submitting…'
                          : listingStatus === 'draft'
                            ? 'Submit for review'
                            : 'Resubmit for review'
                      }
                      busy={busy}
                      onPress={handleSubmit}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.footerRow}>
                  <SecondaryBtn
                    label="Back"
                    disabled={busy}
                    onPress={() => setStep(step - 1)}
                  />
                  <View style={{ flex: 1 }}>
                    <PrimaryBtn
                      label={busy ? 'Saving…' : 'Continue'}
                      busy={busy}
                      onPress={() => saveAndGo(step + 1)}
                    />
                  </View>
                </View>
              )}
            </SafeAreaView>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}

function Chip({ label, active, onPress, disabled }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, active && styles.chipOn, disabled && styles.dim]}
    >
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

function VehicleCard({
  label,
  count,
  disabled,
  onAdd,
  onDecrease,
  onIncrease,
}) {
  const selected = count > 0;
  const marker = label.charAt(0).toUpperCase();

  return (
    <View style={[styles.vehicleCard, selected && styles.vehicleCardOn]}>
      <Text style={styles.vehicleLabel}>{label}</Text>
      {selected ? (
        <View style={styles.vehicleControls}>
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={disabled}
            onPress={onDecrease}
            style={[styles.vehicleStepBtn, disabled && styles.dim]}
          >
            <Text style={styles.vehicleStepText}>-</Text>
          </TouchableOpacity>
          <View style={styles.vehicleMarker}>
            <Text style={styles.vehicleMarkerText}>{marker}</Text>
          </View>
          <Text style={styles.vehicleCount}>{count}</Text>
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={disabled}
            onPress={onIncrease}
            style={[styles.vehicleStepBtn, disabled && styles.dim]}
          >
            <Text style={styles.vehicleStepText}>+</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.vehicleAddRow}>
          <View style={styles.vehicleMarker}>
            <Text style={styles.vehicleMarkerText}>{marker}</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={disabled}
            onPress={onAdd}
            style={[styles.vehicleAddBtn, disabled && styles.dim]}
          >
            <Text style={styles.vehicleAddText}>Add</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function PrimaryBtn({ label, onPress, busy }) {
  return (
    <TouchableOpacity
      activeOpacity={0.88}
      disabled={busy}
      onPress={onPress}
      style={[styles.primaryBtn, busy && styles.dim]}
    >
      {busy ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <Text style={styles.primaryBtnText}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

function SecondaryBtn({ label, onPress, disabled }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[styles.secondaryBtn, disabled && styles.dim]}
    >
      <Text style={styles.secondaryBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

function SummaryRow({ label, value, last }) {
  return (
    <View style={[styles.summaryRow, !last && styles.summaryBorder]}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  safe: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  topBack: {
    minWidth: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topBackText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.secondary,
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  topStep: {
    minWidth: 64,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  progressTrack: {
    marginHorizontal: 20,
    marginTop: 2,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(14,59,53,0.1)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 999,
  },
  progressCaption: {
    marginTop: 10,
    marginBottom: 8,
    marginHorizontal: 20,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  block: {
    gap: 14,
  },
  h1: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.secondaryDeep,
    letterSpacing: -0.3,
  },
  lead: {
    marginTop: -2,
    marginBottom: 4,
    fontSize: 16,
    lineHeight: 23,
    color: '#6F757C',
  },
  artWrap: {
    marginTop: 18,
    marginBottom: 20,
    minHeight: 250,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondaryDeep,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.18)',
  },
  chipOn: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },
  chipTextOn: {
    color: colors.white,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(14,59,53,0.28)',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkMark: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  checkLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.secondaryDeep,
  },
  fieldInput: {
    fontSize: 17,
  },
  capacityCard: {
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  capacityLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  capacityValue: {
    marginTop: 4,
    fontSize: 28,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  capacityHint: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  vehicleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  vehicleCard: {
    width: '48%',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.12)',
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  vehicleCardOn: {
    borderColor: 'rgba(14,59,53,0.2)',
    backgroundColor: 'rgba(229,244,236,0.65)',
  },
  vehicleLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  vehicleAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  vehicleControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  vehicleMarker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleMarkerText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.secondary,
  },
  vehicleAddBtn: {
    backgroundColor: '#1D6A58',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  vehicleAddText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  vehicleStepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleStepText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondaryDeep,
  },
  vehicleCount: {
    minWidth: 18,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  summary: {
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.1)',
    overflow: 'hidden',
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  summaryBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(14,59,53,0.1)',
  },
  summaryLabel: {
    width: 78,
    fontSize: 13,
    color: colors.textMuted,
  },
  summaryValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondaryDeep,
  },
  error: {
    marginTop: 16,
    backgroundColor: colors.errorSoft,
    color: colors.secondaryDeep,
    padding: 12,
    borderRadius: 12,
    overflow: 'hidden',
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(14,59,53,0.1)',
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: '#2C9A6E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    minHeight: 50,
    minWidth: 88,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.2)',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryBtnText: {
    color: colors.secondary,
    fontSize: 15,
    fontWeight: '600',
  },
  dim: {
    opacity: 0.7,
  },
});
