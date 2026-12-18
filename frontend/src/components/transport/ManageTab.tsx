import { useCallback, useEffect, useState } from 'react';
import { CircleAlert, Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { transportApi } from '../../lib/api';
import { formatCurrency, formatDate, formatTime } from '../../lib/format';
import type { Route, Schedule, Transport } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { ModeIcon } from './ModeIcon';
import { RouteLine } from './RouteLine';
import { RouteFormModal } from './RouteFormModal';
import { ScheduleFormModal } from './ScheduleFormModal';
import { TransportFormModal } from './TransportFormModal';
import { errorMessage, formatDuration, normalizeMode } from './helpers';

type ManageForm = 'transport' | 'route' | 'schedule' | null;

const SKELETON_SECTIONS = [0, 1, 2];

export function ManageTab() {
  const toast = useToast();
  const [transports, setTransports] = useState<Transport[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<ManageForm>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      transportApi.listTransports(),
      transportApi.listRoutes(),
      transportApi.listSchedules(),
    ])
      .then(([transportList, routeList, scheduleList]) => {
        if (cancelled) return;
        setTransports(transportList);
        setRoutes(routeList);
        setSchedules(scheduleList);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(errorMessage(err, 'Could not load fleet, routes and schedules.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const refresh = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const closeForm = useCallback(() => setForm(null), []);

  const handleTransportCreated = (transport: Transport) => {
    toast.success(`Transport "${transport.name}" added to the fleet.`);
    setForm(null);
    refresh();
  };

  const handleRouteCreated = (route: Route) => {
    toast.success(`Route ${route.origin} → ${route.destination} added.`);
    setForm(null);
    refresh();
  };

  const handleScheduleCreated = (schedule: Schedule) => {
    toast.success(
      `Schedule published: ${schedule.origin} → ${schedule.destination} on ${formatDate(schedule.date)}.`,
    );
    setForm(null);
    refresh();
  };

  const activeTransports = transports.filter((transport) => transport.isActive);
  const openSeats = schedules.reduce((sum, schedule) => sum + schedule.availableSeats, 0);

  return (
    <div className="tp-manage">
      <div className="tp-manage-bar">
        <div className="tp-manage-bar-copy">
          <h2 className="tp-manage-title">Operator desk</h2>
          <p>Add vehicles and routes, then publish dated departures with their seat maps and fares.</p>
        </div>
        <div className="tp-manage-actions">
          <Button
            variant="secondary"
            icon={<Plus size={16} aria-hidden="true" />}
            onClick={() => setForm('transport')}
          >
            New transport
          </Button>
          <Button
            variant="secondary"
            icon={<Plus size={16} aria-hidden="true" />}
            onClick={() => setForm('route')}
          >
            New route
          </Button>
          <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => setForm('schedule')}>
            Publish schedule
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="tp-manage-loading" aria-busy="true">
          {SKELETON_SECTIONS.map((item) => (
            <div className="tp-manage-card" key={item} aria-hidden="true">
              <Skeleton variant="text" width="40%" height={22} />
              <Skeleton variant="text" width="75%" />
              <Skeleton variant="text" width="55%" />
            </div>
          ))}
          <span className="sr-only" role="status">
            Loading operator data…
          </span>
        </div>
      ) : error ? (
        <div className="tp-alert" role="alert">
          <span className="tp-alert-copy">
            <CircleAlert size={17} aria-hidden="true" /> {error}
          </span>
          <Button size="sm" variant="secondary" onClick={refresh}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <section className="tp-manage-section" aria-labelledby="tp-manage-schedules">
            <div className="tp-manage-section-head">
              <h3 id="tp-manage-schedules">Published schedules</h3>
              <span className="tp-manage-count">
                {schedules.length} total · {openSeats} seats open
              </span>
            </div>
            {schedules.length === 0 ? (
              <p className="tp-inline-empty">
                No schedules yet. Publish your first departure to open it for booking.
              </p>
            ) : (
              <ul className="tp-mgmt-list">
                {schedules.map((schedule) => {
                  const soldOut = schedule.availableSeats <= 0;
                  const mode = normalizeMode(schedule.mode);
                  const seatTone = soldOut ? 'rose' : schedule.availableSeats <= 5 ? 'sun' : 'sage';
                  return (
                    <li className="tp-mgmt-row" key={schedule.id}>
                      <span className="tp-mgmt-icon" aria-hidden="true">
                        <ModeIcon mode={mode} size={18} />
                      </span>
                      <div className="tp-mgmt-main">
                        <RouteLine origin={schedule.origin} destination={schedule.destination} compact />
                        <p className="tp-mgmt-meta">
                          {mode} · {formatDate(schedule.date)} · {formatTime(schedule.departureTime)}
                        </p>
                      </div>
                      <div className="tp-mgmt-side">
                        <span className="tp-mgmt-price">{formatCurrency(schedule.price)}</span>
                        <Badge tone={seatTone} dot>
                          {soldOut ? 'Sold out' : `${schedule.availableSeats} of ${schedule.seats} open`}
                        </Badge>
                        <Badge>{schedule.status}</Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="tp-manage-section" aria-labelledby="tp-manage-transports">
            <div className="tp-manage-section-head">
              <h3 id="tp-manage-transports">Fleet</h3>
              <span className="tp-manage-count">
                {transports.length} {transports.length === 1 ? 'vehicle' : 'vehicles'}
              </span>
            </div>
            {transports.length === 0 ? (
              <p className="tp-inline-empty">
                No transports yet. Add a bus or train to control seat capacity.
              </p>
            ) : (
              <div className="tp-manage-grid">
                {transports.map((transport) => {
                  const mode = normalizeMode(transport.mode);
                  return (
                    <article className="tp-manage-card" key={transport.id}>
                      <div className="tp-manage-card-head">
                        <span className="tp-mode-chip">
                          <ModeIcon mode={mode} size={15} />
                          {mode}
                        </span>
                        <Badge tone={transport.isActive ? 'sage' : 'neutral'} dot>
                          {transport.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <h4 className="tp-manage-card-title">{transport.name}</h4>
                      <p className="tp-manage-card-sub">
                        {transport.operatorName || 'Independent operator'} · Code {transport.code}
                      </p>
                      <p className="tp-manage-card-fact">{transport.totalSeats} seats</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="tp-manage-section" aria-labelledby="tp-manage-routes">
            <div className="tp-manage-section-head">
              <h3 id="tp-manage-routes">Routes</h3>
              <span className="tp-manage-count">
                {routes.length} {routes.length === 1 ? 'route' : 'routes'}
              </span>
            </div>
            {routes.length === 0 ? (
              <p className="tp-inline-empty">
                No routes yet. Save a city pair so future schedules can reuse it.
              </p>
            ) : (
              <div className="tp-manage-grid">
                {routes.map((route) => {
                  const duration = formatDuration(route.estimatedMinutes);
                  const facts = [
                    route.distanceKm !== null ? `${route.distanceKm} km` : null,
                    duration ? `${duration} travel` : null,
                  ].filter((fact): fact is string => fact !== null);
                  return (
                    <article className="tp-manage-card" key={route.id}>
                      <RouteLine origin={route.origin} destination={route.destination} compact />
                      <p className="tp-manage-card-sub">
                        {facts.length > 0
                          ? facts.join(' · ')
                          : 'No distance or duration recorded'}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {form === 'transport' ? (
        <TransportFormModal onClose={closeForm} onCreated={handleTransportCreated} />
      ) : null}
      {form === 'route' ? (
        <RouteFormModal onClose={closeForm} onCreated={handleRouteCreated} />
      ) : null}
      {form === 'schedule' ? (
        <ScheduleFormModal
          transports={activeTransports}
          routes={routes}
          onClose={closeForm}
          onCreated={handleScheduleCreated}
        />
      ) : null}
    </div>
  );
}
