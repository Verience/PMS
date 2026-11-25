import { useCallback, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import {
  getParkingLocation,
  updateParkingOperations,
  ApiError,
} from '../api';
import { Field } from '../components/Field';
import { ParkingImageGallery } from '../components/ParkingImageGallery';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenChrome } from '../components/ScreenChrome';
import { VEHICLE_OPTIONS } from '../parking/onboarding';
import { colors } from '../theme/colors';

function Chip({ label, active, onPress, disabled }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, active && styles.chipOn]}
    >
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Stepper({ label, hint, value, onChange, disabled }) {
  return (
    <View style={styles.stepper}>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepperLabel}>{label}</Text>
        {hint ? <Text style={styles.stepperHint}>{hint}</Text> : null}
      </View>
      <TouchableOpacity
        disabled={disabled || value <= 0}
        onPress={() => onChange(Math.max(0, value - 1))}
        style={[styles.stepBtn, (disabled || value <= 0) && styles.stepBtnOff]}
      >
        <Text style={styles.stepBtnText}>−</Text>
      </TouchableOpacity>
      <Text style={styles.stepValue}>{value}</Text>
      <TouchableOpacity
        disabled={disabled}
        onPress={() => onChange(value + 1)}
        style={[styles.stepBtn, disabled && styles.stepBtnOff]}
      >
        <Text style={styles.stepBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

export function ManageParkingScreen({ navigation, route }) {
  const id = route.params?.id;
  const [location, setLocation] = useState(null);
  const [images, setImages] = useState([]);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    if (!id) {
      setError('Missing parking id.');
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const result = await getParkingLocation(id);
      const next = result.data?.location;
      if (!next) {
        setError('Parking not found.');
        return;
      }
      if (next.status !== 'active' && next.status !== 'approved') {
        setError('Only a live listing can be managed from here.');
        setLocation(next);
        setForm(null);
        return;
      }
      setLocation(next);
      setImages(Array.isArray(next.images) ? next.images : []);
      setForm({
        capacity: next.capacity != null ? String(next.capacity) : '',
        priceHourly: next.priceHourly != null ? String(next.priceHourly) : '',
        priceDaily: next.priceDaily != null ? String(next.priceDaily) : '',
        openTime: next.openTime || '',
        closeTime: next.closeTime || '',
        covered: Boolean(next.covered),
        vehicleTypes: Array.isArray(next.vehicleTypes) ? [...next.vehicleTypes] : [],
        bookingsPaused: Boolean(next.bookingsPaused),
        blockedSpots: Number(next.blockedSpots || 0),
        maintenanceSpots: Number(next.maintenanceSpots || 0),
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load listing.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function toggleVehicle(value) {
    setForm((prev) => {
      const has = prev.vehicleTypes.includes(value);
      return {
        ...prev,
        vehicleTypes: has
          ? prev.vehicleTypes.filter((item) => item !== value)
          : [...prev.vehicleTypes, value],
      };
    });
    setMessage(null);
  }

  async function handleSave() {
    const capacity = Number(form.capacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      setError('Capacity must be a whole number of at least 1.');
      return;
    }
    if (form.blockedSpots + form.maintenanceSpots > capacity) {
      setError('Blocked and maintenance spots cannot exceed capacity.');
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const result = await updateParkingOperations(id, {
        capacity,
        priceHourly: form.priceHourly === '' ? null : Number(form.priceHourly),
        priceDaily: form.priceDaily === '' ? null : Number(form.priceDaily),
        openTime: form.openTime.trim() || null,
        closeTime: form.closeTime.trim() || null,
        covered: form.covered,
        vehicleTypes: form.vehicleTypes,
        bookingsPaused: form.bookingsPaused,
        blockedSpots: form.blockedSpots,
        maintenanceSpots: form.maintenanceSpots,
      });
      const next = result.data?.location;
      setLocation(next);
      setMessage('Saved. Confirmed bookings keep their original price.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return (
      <ScreenChrome
        title="Manage"
        subtitle="Capacity, pricing and availability"
        onBack={() => navigation.goBack()}
      >
        <View style={styles.centered}>
          {error ? (
            <Text style={styles.error}>{error}</Text>
          ) : (
            <ActivityIndicator color={colors.primary} size="large" />
          )}
        </View>
      </ScreenChrome>
    );
  }

  const available = location?.availableSpots;
  const occupied = location?.occupiedSpots ?? 0;

  return (
    <ScreenChrome
      title={location?.name || 'Manage'}
      subtitle="Capacity, pricing and availability"
      onBack={() => navigation.goBack()}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{available ?? '—'}</Text>
              <Text style={styles.statLabel}>Open now</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{occupied}</Text>
              <Text style={styles.statLabel}>Parked</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{form.capacity || '—'}</Text>
              <Text style={styles.statLabel}>Capacity</Text>
            </View>
          </View>

          <Text style={styles.note}>
            Address stays as submitted. Changes here apply to future bookings only.
          </Text>

          <ParkingImageGallery
            locationId={id}
            images={images}
            onChange={setImages}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={saving}
            onPress={() =>
              setForm((prev) => ({ ...prev, bookingsPaused: !prev.bookingsPaused }))
            }
            style={[styles.pauseRow, form.bookingsPaused && styles.pauseRowOn]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.pauseTitle}>
                {form.bookingsPaused ? 'New bookings paused' : 'Accepting bookings'}
              </Text>
              <Text style={styles.pauseHint}>
                Pause stops new bookings. Cars already inside stay put.
              </Text>
            </View>
            <Text style={styles.pauseAction}>
              {form.bookingsPaused ? 'Resume' : 'Pause'}
            </Text>
          </TouchableOpacity>

          <Stepper
            label="Blocked spots"
            hint="Held back for a short time"
            value={form.blockedSpots}
            disabled={saving}
            onChange={(blockedSpots) => setForm((prev) => ({ ...prev, blockedSpots }))}
          />
          <Stepper
            label="Maintenance"
            hint="Unavailable while something is being fixed"
            value={form.maintenanceSpots}
            disabled={saving}
            onChange={(maintenanceSpots) =>
              setForm((prev) => ({ ...prev, maintenanceSpots }))
            }
          />

          <Field
            label="Capacity (spots)"
            value={form.capacity}
            onChangeText={(capacity) => setForm((prev) => ({ ...prev, capacity }))}
            keyboardType="number-pad"
            editable={!saving}
          />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Field
                label="Hourly (₹)"
                value={form.priceHourly}
                onChangeText={(priceHourly) =>
                  setForm((prev) => ({ ...prev, priceHourly }))
                }
                keyboardType="decimal-pad"
                editable={!saving}
              />
            </View>
            <View style={styles.col}>
              <Field
                label="Daily (₹)"
                value={form.priceDaily}
                onChangeText={(priceDaily) =>
                  setForm((prev) => ({ ...prev, priceDaily }))
                }
                keyboardType="decimal-pad"
                editable={!saving}
              />
            </View>
          </View>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Field
                label="Opens"
                value={form.openTime}
                onChangeText={(openTime) => setForm((prev) => ({ ...prev, openTime }))}
                placeholder="08:00"
                editable={!saving}
              />
            </View>
            <View style={styles.col}>
              <Field
                label="Closes"
                value={form.closeTime}
                onChangeText={(closeTime) =>
                  setForm((prev) => ({ ...prev, closeTime }))
                }
                placeholder="22:00"
                editable={!saving}
              />
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={saving}
            onPress={() => setForm((prev) => ({ ...prev, covered: !prev.covered }))}
            style={styles.checkRow}
          >
            <View style={[styles.checkBox, form.covered && styles.checkBoxOn]}>
              {form.covered ? <Text style={styles.checkMark}>✓</Text> : null}
            </View>
            <Text style={styles.checkLabel}>Covered parking</Text>
          </TouchableOpacity>

          <Text style={styles.fieldLabel}>Vehicle types</Text>
          <View style={styles.chips}>
            {VEHICLE_OPTIONS.map((opt) => (
              <Chip
                key={opt.value}
                label={opt.label}
                active={form.vehicleTypes.includes(opt.value)}
                disabled={saving}
                onPress={() => toggleVehicle(opt.value)}
              />
            ))}
          </View>

          <PrimaryButton
            label={saving ? 'Saving…' : 'Save changes'}
            onPress={handleSave}
            busy={saving}
          />
          {message ? <Text style={styles.success}>{message}</Text> : null}
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenChrome>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { paddingHorizontal: 20, paddingBottom: 48, gap: 14 },
  stats: {
    flexDirection: 'row',
    gap: 10,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  pauseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    padding: 14,
  },
  pauseRowOn: {
    backgroundColor: 'rgba(253,202,94,0.35)',
    borderColor: 'transparent',
  },
  pauseTitle: { fontSize: 15, fontWeight: '800', color: colors.secondaryDeep },
  pauseHint: { marginTop: 3, fontSize: 12, lineHeight: 17, color: colors.secondary },
  pauseAction: { fontSize: 14, fontWeight: '800', color: colors.secondary },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.08)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  stepperLabel: { fontSize: 15, fontWeight: '700', color: colors.secondaryDeep },
  stepperHint: { marginTop: 2, fontSize: 12, color: colors.textMuted },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnOff: { opacity: 0.4 },
  stepBtnText: { fontSize: 20, fontWeight: '700', color: colors.secondaryDeep },
  stepValue: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: colors.secondaryDeep,
  },
  twoCol: { flexDirection: 'row', gap: 12 },
  col: { flex: 1 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: { backgroundColor: colors.secondary },
  checkMark: { color: colors.white, fontSize: 13, fontWeight: '800' },
  checkLabel: { fontSize: 15, fontWeight: '600', color: colors.secondaryDeep },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.secondaryDeep },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(14,59,53,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.secondary },
  chipTextOn: { color: colors.white },
  success: { fontSize: 14, lineHeight: 20, color: colors.secondary },
  error: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondaryDeep,
    backgroundColor: colors.errorSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
});
