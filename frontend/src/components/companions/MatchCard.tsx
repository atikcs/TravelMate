import { useState, type CSSProperties } from 'react';
import { CalendarDays, MapPin, Send, Sparkles, Users, Wallet } from 'lucide-react';
import { formatCurrency, formatDateRange, titleCase } from '../../lib/format';
import { getDestinationImage } from '../../lib/images';
import type { TravelMatch } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AvatarStack } from './AvatarStack';
import { crewProgress, isCrewFull, seatsLeft } from './utils';

export interface MatchCardProps {
  match: TravelMatch;
  /** Rotates fallback imagery for unknown destinations. */
  index: number;
  onApply: (match: TravelMatch) => void;
}

/** A suggested companion trip with a prominent match-score ring and the reasons behind it. */
export function MatchCard({ match, index, onApply }: MatchCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = getDestinationImage(match.destination, null, index);
  const score = Math.max(0, Math.min(100, Math.round(match.matchScore)));
  const reasons = match.matchReason
    .split(',')
    .map((reason) => reason.trim())
    .filter(Boolean);
  const full = isCrewFull(match);
  const openSeats = seatsLeft(match);
  const progress = crewProgress(match.members, match.maxMembers);

  return (
    <article className="companions-match">
      <div className="companions-match-top">
        <div
          className="companions-match-thumb"
          style={{ '--companion-accent': image.accent } as CSSProperties}
        >
          {imageFailed ? (
            <span className="companions-match-fallback" aria-hidden="true">
              <MapPin size={22} strokeWidth={1.7} />
            </span>
          ) : (
            <img
              src={image.url}
              alt={image.alt}
              width={200}
              height={200}
              loading="lazy"
              decoding="async"
              onError={() => setImageFailed(true)}
            />
          )}
        </div>

        <div className="companions-match-heading">
          <p className="eyebrow eyebrow-plain companions-match-kicker">
            <span>Suggested match</span>
            <Badge dot>{titleCase(match.status)}</Badge>
          </p>
          <h3 className="companions-match-title">{match.destination}</h3>
          <p className="companions-match-date">
            <CalendarDays size={15} strokeWidth={2.1} aria-hidden="true" />
            <span>{formatDateRange(match.date, match.endDate)}</span>
          </p>
        </div>

        <div className="companions-score" role="img" aria-label={`Match score ${score} out of 100`}>
          <div
            className="companions-score-ring"
            style={{ '--score': `${score}%` } as CSSProperties}
            aria-hidden="true"
          >
            <span className="companions-score-value">{score}</span>
          </div>
          <span className="companions-score-label" aria-hidden="true">
            match
          </span>
        </div>
      </div>

      {reasons.length > 0 ? (
        <ul className="companions-reasons" role="list" aria-label="Why this trip matches">
          {reasons.map((reason, reasonIndex) => (
            <li key={`${reason}-${reasonIndex}`} className="companions-reason">
              <Sparkles size={13} strokeWidth={2.1} aria-hidden="true" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {match.description ? (
        <p className="companions-match-desc">{match.description}</p>
      ) : (
        <p className="companions-match-desc is-empty">
          No note from the host yet — ask what they have in mind.
        </p>
      )}

      <div className="companions-meta">
        <span className="companions-meta-item">
          <Wallet size={15} strokeWidth={2.1} aria-hidden="true" />
          {match.budget !== null ? `${formatCurrency(match.budget)} budget` : 'Budget open'}
        </span>
        <span className="companions-meta-item">
          <Users size={15} strokeWidth={2.1} aria-hidden="true" />
          {openSeats > 0 ? `${openSeats} seat${openSeats === 1 ? '' : 's'} open` : 'Crew complete'}
        </span>
      </div>

      <div className="companions-crew">
        <AvatarStack
          count={match.members}
          label={`${match.members} of ${match.maxMembers} travellers joined`}
        />
        <div className="companions-crew-copy">
          <strong>
            {match.members} of {match.maxMembers} travellers
          </strong>
          <span>{openSeats > 0 ? `Room for ${openSeats} more` : 'Crew complete'}</span>
        </div>
      </div>

      <div
        className="progress"
        data-tone={full ? undefined : 'sage'}
        role="progressbar"
        aria-label={`${match.members} of ${match.maxMembers} travellers joined`}
        aria-valuemin={0}
        aria-valuemax={match.maxMembers}
        aria-valuenow={match.members}
      >
        <span style={{ '--progress': `${progress}%` } as CSSProperties} />
      </div>

      <div className="companions-match-actions">
        <Button
          variant="primary"
          size="sm"
          icon={full ? undefined : <Send size={15} strokeWidth={2.1} aria-hidden="true" />}
          disabled={full}
          onClick={() => onApply(match)}
          aria-label={full ? `${match.destination}: crew full` : `Apply to join ${match.destination}`}
        >
          {full ? 'Crew full' : 'Apply to join'}
        </Button>
      </div>
    </article>
  );
}
