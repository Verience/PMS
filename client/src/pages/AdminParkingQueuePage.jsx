import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listAdminParkingLocations, ApiError } from '../api';
import { PageMotion } from '../components';

function formatStatus(status) {
  return String(status || '').replace(/_/g, ' ');
}

export function AdminParkingQueuePage() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    listAdminParkingLocations('under_review', { signal: controller.signal })
      .then((result) => {
        setLocations(result.data?.locations || []);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') {
          return;
        }
        setError(
          err instanceof ApiError ? err.message : 'Could not load queue.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  if (loading) {
    return <p className="font-ui text-muted">Loading review queue…</p>;
  }

  return (
    <PageMotion>
      <h1
        data-motion="title"
        className="font-brand text-3xl font-bold tracking-tight text-secondary"
      >
        Parking review
      </h1>
      <p data-motion="body" className="mt-2 font-ui text-base text-muted">
        Listings waiting for approval. Primary Admin UI is now{' '}
        <span className="text-secondary">Main/Admin</span> (localhost:5174) —
        this PMS page is a temporary fallback.
      </p>

      <div data-motion="form" className="mt-8 space-y-4">
        {locations.length === 0 ? (
          <p className="font-ui text-muted">No parkings under review.</p>
        ) : (
          <ul className="space-y-3">
            {locations.map((loc) => (
              <li
                key={loc.id}
                className="rounded-2xl border border-border/30 bg-surface-elevated px-4 py-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-brand text-lg font-semibold text-secondary">
                      {loc.name || 'Untitled'}
                    </p>
                    <p className="mt-1 font-ui text-sm text-muted">
                      {formatStatus(loc.status)}
                      {` · ${loc.ownerDisplayName || 'Name not set'}`}
                      {loc.ownerPhone ? ` · ${loc.ownerPhone}` : ''}
                      {loc.capacity ? ` · ${loc.capacity} spots` : ''}
                    </p>
                  </div>
                  <Link
                    to={`/admin/parking/${loc.id}`}
                    className="rounded-lg bg-secondary px-3 py-2 font-ui text-sm font-medium text-surface no-underline"
                  >
                    Review
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}

        {error ? (
          <p
            className="rounded-xl bg-accent-soft px-3 py-3 font-ui text-sm text-secondary-deep"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </div>
    </PageMotion>
  );
}
