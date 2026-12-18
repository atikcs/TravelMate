import { useState, type CSSProperties } from 'react';
import {
  CalendarDays,
  Inbox,
  MapPin,
  Pencil,
  Route,
  Send,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { formatCurrency, formatDate, formatDateRange, titleCase } from '../../lib/format';
import { getDestinationImage } from '../../lib/images';
import type { TravelRequest } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AvatarStack } from './AvatarStack';
import { crewProgress, isCrewFull, seatsLeft } from './utils';

export interface RequestCardProps {
  request: TravelRequest;
  /** Rotates fallback imagery for unknown destinations. */
  index: number;
  isOwner: boolean;
  onApply?: (request: TravelRequest) => void;
  onViewGroup?: (groupId: string, destination: string) => void;
  /** Owner actions — passing any of these switches the card into host view. */
  onEdit?: (request: TravelRequest) => void;
  onDelete?: (request: TravelRequest) => void;
  onInbox?: (request: TravelRequest) => void;
}

/** Travel-request card styled like a postcard: photo, stamp, crew stack and progress. */
export function RequestCard({
  request,
  index,
  isOwner,
  onApply,
  onViewGroup,
  onEdit,
  onDelete,
  onInbox,
}: RequestCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = getDestinationImage(request.destination, null, index);
  const full = isCrewFull(request);
  const openSeats = seatsLeft(request);
  const progress = crewProgress(request.members, request.maxMembers);
  const dateLabel = formatDateRange(request.date, request.endDate);
  const hostActions = isOwner && Boolean(onEdit || onDelete || onInbox);

  const openGroup = () => {
    if (request.travelGroupId) onViewGroup?.(request.travelGroupId, request.destination);
  };

  return (
    <article className="companions-postcard">
      <div
        className="companions-postcard-media"
        style={{ '--companion-accent': image.accent } as CSSProperties}
      >
        {imageFailed ? (
          <span className="companions-postcard-fallback" aria-hidden="true">
            <MapPin size={32} strokeWidth={1.6} />
          </span>
        ) : (
          <img
            src={image.url}
            alt={image.alt}
            width={640}
            height={400}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        )}
        <div className="companions-postcard-badges">
          <Badge dot>{titleCase(request.status)}</Badge>
          {isOwner ? <Badge tone="ink">Your trip</Badge> : null}
        </div>
        <span className="companions-stamp" aria-hidden="true">
          <Route size={18} strokeWidth={2} />
        </span>
      </div>

      <div className="companions-postcard-body">
        <div className="companions-postcard-heading">
          <h3 className="companions-postcard-title">{request.destination}</h3>
          <p className="companions-postcard-date">
            <CalendarDays size={15} strokeWidth={2.1} aria-hidden="true" />
            <span>{dateLabel}</span>
          </p>
        </div>

        {request.description ? (
          <p className="companions-postcard-desc">{request.description}</p>
        ) : (
          <p className="companions-postcard-desc is-empty">
            No note from the host yet — ask what they have in mind.
          </p>
        )}

        <div className="companions-meta">
          <span className="companions-meta-item">
            <Wallet size={15} strokeWidth={2.1} aria-hidden="true" />
            {request.budget !== null ? `${formatCurrency(request.budget)} budget` : 'Budget open'}
          </span>
        </div>

        <div className="companions-crew">
          <AvatarStack
            count={request.members}
            label={`${request.members} of ${request.maxMembers} travellers joined`}
          />
          <div className="companions-crew-copy">
            <strong>
              {openSeats > 0
                ? `${openSeats} seat${openSeats === 1 ? '' : 's'} open`
                : 'Crew complete'}
            </strong>
            <span>
              {request.members} of {request.maxMembers} travellers
            </span>
          </div>
        </div>

        <div
          className="progress"
          data-tone={full ? undefined : 'sage'}
          role="progressbar"
          aria-label={`${request.members} of ${request.maxMembers} travellers joined`}
          aria-valuemin={0}
          aria-valuemax={request.maxMembers}
          aria-valuenow={request.members}
        >
          <span style={{ '--progress': `${progress}%` } as CSSProperties} />
        </div>

        <div className="companions-postcard-foot">
          <span className="companions-host">
            <span className="companions-host-mark" aria-hidden="true">
              <UserRound size={14} strokeWidth={2.2} />
            </span>
            {isOwner ? 'You’re hosting' : 'Hosted by a traveller'}
          </span>
          <span className="companions-posted">Posted {formatDate(request.createdAt)}</span>
        </div>

        <div className="companions-card-actions">
          {hostActions ? (
            <>
              {onInbox ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Inbox size={16} strokeWidth={2.1} aria-hidden="true" />}
                  onClick={() => onInbox(request)}
                  aria-label={`Open proposals inbox for ${request.destination}`}
                >
                  Inbox
                </Button>
              ) : null}
              {onEdit ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Pencil size={15} strokeWidth={2.1} aria-hidden="true" />}
                  onClick={() => onEdit(request)}
                  aria-label={`Edit ${request.destination} trip`}
                >
                  Edit
                </Button>
              ) : null}
              {request.travelGroupId && onViewGroup ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Users size={16} strokeWidth={2.1} aria-hidden="true" />}
                  onClick={openGroup}
                  aria-label={`View group for ${request.destination}`}
                >
                  View group
                </Button>
              ) : null}
              {onDelete ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="companions-btn-danger"
                  icon={<Trash2 size={15} strokeWidth={2.1} aria-hidden="true" />}
                  onClick={() => onDelete(request)}
                  aria-label={`Delete ${request.destination} trip`}
                >
                  Delete
                </Button>
              ) : null}
            </>
          ) : (
            <>
              {request.travelGroupId && onViewGroup ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Users size={16} strokeWidth={2.1} aria-hidden="true" />}
                  onClick={openGroup}
                  aria-label={`View group for ${request.destination}`}
                >
                  View group
                </Button>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                icon={isOwner || full ? undefined : <Send size={15} strokeWidth={2.1} aria-hidden="true" />}
                disabled={isOwner || full}
                onClick={() => onApply?.(request)}
                aria-label={
                  isOwner
                    ? `${request.destination}: your trip`
                    : full
                      ? `${request.destination}: crew full`
                      : `Apply to join ${request.destination}`
                }
              >
                {isOwner ? 'Your trip' : full ? 'Crew full' : 'Apply to join'}
              </Button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
