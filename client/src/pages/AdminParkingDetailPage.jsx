import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getAdminParkingLocation,
  approveAdminParkingLocation,
  rejectAdminParkingLocation,
  ApiError,
} from '../api';
import { PageMotion } from '../components';

function Row({ label, value }) {
  return (
    <div className="flex gap-3 border-b border-border/15 pb-2 last:border-0">
      <dt className="w-32 shrink-0 font-ui text-sm text-muted">{label}</dt>
      <dd className="font-ui text-sm font-medium text-secondary">{value}</dd>
    </div>
  );
}

export function AdminParkingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getAdminParkingLocation(id, { signal: controller.signal })
      .then((result) => {
        setLocation(result.data?.location || null);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') {
          return;
        }
        setError(
          err instanceof ApiError ? err.message : 'Could not load listing.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [id]);

  async function handleApprove() {
    setBusy(true);
    setError(null);
    try {
      await approveAdminParkingLocation(id);
      navigate('/admin/parking', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Approve failed.');
      setBusy(false);
    }
  }

  async function handleReject() {
    setBusy(true);
    setError(null);
    try {
      await rejectAdminParkingLocation(id, reason);
      navigate('/admin/parking', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reject failed.');
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="font-ui text-muted">Loading listing…</p>;
  }

  if (!location) {
    return (
      <p className="font-ui text-muted" role="alert">
        {error || 'Listing not found.'}
      </p>
    );
  }

  const canDecide = location.status === 'under_review';

  return (
    <PageMotion>
      <Link
        to="/admin/parking"
        className="font-ui text-sm font-medium text-secondary no-underline"
      >
        ← Review queue
      </Link>

      <h1
        data-motion="title"
        className="mt-4 font-brand text-3xl font-bold text-secondary"
      >
        {location.name || 'Untitled'}
      </h1>
      <p data-motion="body" className="mt-2 font-ui text-muted">
        Status: {String(location.status).replace(/_/g, ' ')}
        {' · '}
        Submitted by {location.ownerDisplayName || 'unnamed owner'}
        {location.ownerPhone ? ` · ${location.ownerPhone}` : ''}
      </p>

      <dl
        data-motion="form"
        className="mt-8 space-y-3 rounded-2xl border border-border/30 bg-surface-muted/60 px-5 py-4"
      >
        <Row
          label="Owner"
          value={location.ownerDisplayName || 'Name not set'}
        />
        <Row label="Owner phone" value={location.ownerPhone || '—'} />
        <Row label="Type" value={location.locationType || '—'} />
        <Row label="Address" value={location.addressLine1 || '—'} />
        <Row label="Landmark" value={location.landmark || '—'} />
        <Row
          label="Coords"
          value={
            location.latitude || location.longitude
              ? `${location.latitude ?? '—'}, ${location.longitude ?? '—'}`
              : '—'
          }
        />
        <Row label="Capacity" value={location.capacity ?? '—'} />
        <Row label="Covered" value={location.covered ? 'Yes' : 'No'} />
        <Row
          label="Vehicles"
          value={
            location.vehicleTypes?.length
              ? location.vehicleTypes.join(', ')
              : '—'
          }
        />
        <Row
          label="Hourly"
          value={location.priceHourly != null ? `₹${location.priceHourly}` : '—'}
        />
        <Row
          label="Daily"
          value={location.priceDaily != null ? `₹${location.priceDaily}` : '—'}
        />
        <Row
          label="Hours"
          value={`${location.openTime || '—'} – ${location.closeTime || '—'}`}
        />
      </dl>

      {canDecide ? (
        <div className="mt-8 space-y-4">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleApprove}
              className="rounded-xl bg-primary px-6 py-3 font-ui text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? 'Working…' : 'Approve'}
            </button>
          </div>

          <label className="block font-ui text-sm font-medium text-secondary">
            Reject reason
            <textarea
              className="mt-1.5 w-full rounded-xl border border-border/50 bg-surface-elevated px-3.5 py-2.5 font-ui text-base text-secondary outline-none focus:border-primary focus:ring-2 focus:ring-primary/25"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
              placeholder="Required to reject"
              maxLength={500}
            />
          </label>
          <button
            type="button"
            disabled={busy || !reason.trim()}
            onClick={handleReject}
            className="rounded-xl border border-border/50 bg-transparent px-6 py-3 font-ui text-sm font-semibold text-secondary disabled:opacity-60"
          >
            Reject
          </button>
        </div>
      ) : (
        <p className="mt-6 font-ui text-sm text-muted">
          This listing is no longer under review.
          {location.reviewNote ? ` Note: ${location.reviewNote}` : ''}
        </p>
      )}

      {error ? (
        <p
          className="mt-6 rounded-xl bg-accent-soft px-3 py-3 font-ui text-sm text-secondary-deep"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </PageMotion>
  );
}
