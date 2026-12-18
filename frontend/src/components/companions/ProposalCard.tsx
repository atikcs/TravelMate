import { Clock, Users } from 'lucide-react';
import { formatDateTime, titleCase } from '../../lib/format';
import type { TravelProposal } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export interface ProposalCardProps {
  proposal: TravelProposal;
  /** Trip destination when already known from a loaded list; omitted otherwise. */
  destination?: string;
  onViewGroup: (groupId: string) => void;
}

const STATUS_COPY: Record<string, string> = {
  pending: 'Waiting for the host to reply.',
  accepted: 'You’re in! The group is ready for planning.',
  rejected: 'Not this time — there are plenty more trips on the board.',
  left: 'You left this group, so your seat is open for someone else.',
  removed: 'The host removed you from this group.',
};

/** One proposal the signed-in traveller sent, with its status and reply timestamps. */
export function ProposalCard({ proposal, destination, onViewGroup }: ProposalCardProps) {
  const status = proposal.status.toLowerCase();
  const note = STATUS_COPY[status] ?? '';
  const canViewGroup = status === 'accepted' && Boolean(proposal.travelGroupId);

  return (
    <article className="companions-proposal" data-status={status}>
      <div className="companions-proposal-top">
        <div className="companions-proposal-status">
          <Badge dot>{titleCase(proposal.status)}</Badge>
          {destination ? <span className="companions-proposal-trip">{destination}</span> : null}
        </div>
        <span className="companions-proposal-time">
          <Clock size={13} strokeWidth={2.1} aria-hidden="true" />
          Sent {formatDateTime(proposal.createdAt)}
        </span>
      </div>

      <p className="companions-proposal-message">{proposal.message}</p>

      {note ? <p className="companions-proposal-note">{note}</p> : null}

      {proposal.respondedAt || canViewGroup ? (
        <div className="companions-proposal-foot">
          <span className="companions-proposal-dates">
            {proposal.respondedAt ? `Answered ${formatDateTime(proposal.respondedAt)}` : ''}
          </span>
          {canViewGroup && proposal.travelGroupId ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<Users size={16} strokeWidth={2.1} aria-hidden="true" />}
              onClick={() => onViewGroup(proposal.travelGroupId ?? '')}
              aria-label="View your trip group"
            >
              View group
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
