import { useState, ViewTransition, type CSSProperties } from 'react';
import { CalendarDays, MapPin, Mountain, Pencil, Trash2, Users } from 'lucide-react';
import { AppLink } from '../ui/AppLink';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { formatCurrency, formatDateRange } from '../../lib/format';
import { getDestinationImage } from '../../lib/images';
import type { Tour } from '../../lib/types';
import { cx } from '../../lib/cx';
import {
  capacityPercent,
  categoryTone,
  isPastDate,
  seatsLeft,
  statusTone,
} from './tourUtils';

export interface TourCardProps {
  tour: Tour;
  index?: number;
  manage?: boolean;
  onEdit?: (tour: Tour) => void;
  onDelete?: (tour: Tour) => void;
}

function tourTitle(tour: Tour): string {
  return tour.title || `${tour.destination} Tour`;
}

interface TourCardContentProps {
  tour: Tour;
  index: number;
  manage: boolean;
}

function TourCardContent({ tour, index, manage }: TourCardContentProps) {
  const image = getDestinationImage(tour.destination, tour.category, index);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageFailed = failedUrl === image.url;

  const remaining = seatsLeft(tour);
  const full = remaining <= 0;
  const past = isPastDate(tour.date);
  const percent = capacityPercent(tour);
  const title = tourTitle(tour);

  return (
    <>
      <div className="tour-card-media-wrap">
        <ViewTransition name={`tour-${tour.id}`} share="morph" default="none">
          <div
            className="tour-card-media"
            style={{ '--tour-accent': image.accent } as CSSProperties}
          >
            {imageFailed ? (
              <div className="tour-media-fallback" role="img" aria-label={image.alt}>
                <Mountain size={34} strokeWidth={1.5} aria-hidden="true" />
              </div>
            ) : (
              <img
                src={image.url}
                alt={image.alt}
                loading="lazy"
                decoding="async"
                onError={() => setFailedUrl(image.url)}
              />
            )}
          </div>
        </ViewTransition>
        <div className="tour-card-badges">
          <Badge tone={categoryTone(tour.category)}>{tour.category}</Badge>
          <Badge tone={statusTone(tour.status)} dot>
            {tour.status}
          </Badge>
        </div>
      </div>

      <div className="tour-card-body">
        <p className="tour-card-place">
          <MapPin size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>{tour.destination}</span>
        </p>
        <h3 className="tour-card-title">{title}</h3>
        <p className="tour-card-dates">
          <CalendarDays size={15} strokeWidth={2} aria-hidden="true" />
          <span>{formatDateRange(tour.date, tour.endDate)}</span>
        </p>

        <div className="tour-card-foot">
          <p className="tour-card-price">
            <span className="tour-card-price-value">{formatCurrency(tour.price)}</span>
            <span className="tour-card-price-unit">/ person</span>
          </p>
          <p
            className={cx(
              'tour-card-seats',
              full && 'is-full',
              !full && past && 'is-muted',
            )}
          >
            <Users size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>
              {manage
                ? `${tour.booked} / ${tour.capacity} booked`
                : full
                  ? 'Sold out'
                  : past
                    ? 'Past date'
                    : `${remaining} ${remaining === 1 ? 'seat' : 'seats'} left`}
            </span>
          </p>
        </div>

        <div
          className="progress tour-card-progress"
          role="progressbar"
          aria-label={`${title}: ${tour.booked} of ${tour.capacity} seats booked`}
          aria-valuemin={0}
          aria-valuemax={tour.capacity}
          aria-valuenow={tour.booked}
        >
          <span style={{ '--progress': `${percent}%` } as CSSProperties} />
        </div>
      </div>
    </>
  );
}

export function TourCard({ tour, index = 0, manage = false, onEdit, onDelete }: TourCardProps) {
  const title = tourTitle(tour);

  if (manage) {
    return (
      <article className="tour-card tour-card-manage">
        <TourCardContent tour={tour} index={index} manage />
        <div className="tour-card-actions">
          <AppLink
            to={`/tours/${tour.id}`}
            className="btn btn-ghost btn-sm"
            aria-label={`View details for ${title}`}
          >
            View details
          </AppLink>
          <Button
            variant="secondary"
            size="sm"
            icon={<Pencil size={15} aria-hidden="true" />}
            onClick={() => onEdit?.(tour)}
            aria-label={`Edit ${title}`}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 size={15} aria-hidden="true" />}
            onClick={() => onDelete?.(tour)}
            aria-label={`Delete ${title}`}
          >
            Delete
          </Button>
        </div>
      </article>
    );
  }

  return (
    <AppLink to={`/tours/${tour.id}`} className="tour-card tour-card-link">
      <TourCardContent tour={tour} index={index} manage={false} />
    </AppLink>
  );
}
