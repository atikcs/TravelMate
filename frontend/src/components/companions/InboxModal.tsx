import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, Check, CircleAlert, Clock, Inbox, UserRound, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { companionsApi } from '../../lib/api';
import { formatDateRange, formatDateTime, titleCase } from '../../lib/format';
import type { TravelProposal, TravelRequest } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { errorMessage } from './utils';

export interface InboxModalProps {
  request: TravelRequest;
  onClose: () => void;
  /** Called after a decision so parent lists refetch. May return a promise. */
  onChanged: () => Promise<void> | void;
}

type Decision = 'accept' | 'reject';

interface BusyDecision {
  id: string;
  decision: Decision;
}

/** Owner's inbox for one trip: read proposals, then accept or decline each pending one. */
export function InboxModal({ request, onClose, onChanged }: InboxModalProps) {
  const toast = useToast();
  const [proposals, setProposals] = useState<TravelProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<BusyDecision | null>(null);
  const seq = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const id = ++seq.current;
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await companionsApi.inbox(request.id);
        if (id !== seq.current) return;
        setProposals(data);
        setLoading(false);
        setError(null);
      } catch (err) {
        if (id !== seq.current) return;
        setLoading(false);
        if (!silent) setError(errorMessage(err));
      }
    },
    [request.id],
  );

  useEffect(() => {
    void load();
    return () => {
      seq.current += 1;
    };
  }, [load]);

  const pendingCount = proposals.filter(
    (proposal) => proposal.status.toLowerCase() === 'pending',
  ).length;

  const decide = async (proposal: TravelProposal, decision: Decision) => {
    if (busy) return;
    setBusy({ id: proposal.id, decision });
    setActionError(null);
    try {
      if (decision === 'accept') {
        const result = await companionsApi.acceptProposal(proposal.id);
        toast.success(
          result.travelGroupId
            ? 'Accepted — they’re part of the group now.'
            : 'Accepted — welcome aboard.',
        );
      } else {
        await companionsApi.rejectProposal(proposal.id);
        toast.info('Proposal declined.');
      }
      await Promise.all([load(true), Promise.resolve(onChanged())]);
    } catch (err) {
      const message = errorMessage(err);
      setActionError(message);
      toast.error(message);
      // Re-sync in case the inbox was stale (already reviewed, group filled, etc.).
      void load(true);
      void onChanged();
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      eyebrow={request.destination}
      title="Who wants to join"
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose} disabled={Boolean(busy)}>
          Close
        </Button>
      }
    >
      <div className="companions-form">
        <div className="companions-inbox-summary">
          <span>
            <CalendarDays size={15} strokeWidth={2.1} aria-hidden="true" />
            {formatDateRange(request.date, request.endDate)}
          </span>
          <span>Review each note, then accept or decline.</span>
        </div>

        {actionError ? (
          <p className="companions-form-alert" role="alert">
            <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{actionError}</span>
          </p>
        ) : null}

        {loading && proposals.length === 0 ? (
          <div className="companions-inbox-list" aria-busy="true" aria-live="polite">
            <span className="sr-only">Loading proposals…</span>
            {[0, 1].map((row) => (
              <div key={row} className="companions-inbox-item" aria-hidden="true">
                <Skeleton variant="text" width="30%" />
                <Skeleton variant="text" width="94%" />
                <Skeleton variant="text" width="72%" />
              </div>
            ))}
          </div>
        ) : error && proposals.length === 0 ? (
          <div className="companions-modal-state" role="alert">
            <span className="companions-state-icon" aria-hidden="true">
              <CircleAlert size={26} strokeWidth={1.8} />
            </span>
            <h3>Couldn’t load proposals</h3>
            <p>{error}</p>
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : proposals.length === 0 ? (
          <EmptyState
            className="companions-empty-compact"
            icon={Inbox}
            title="No proposals yet"
            description="Share your trip in Explore or let matching point travellers your way — notes from interested companions will land here."
          />
        ) : (
          <>
            <p className="companions-inbox-count" aria-live="polite">
              {pendingCount > 0
                ? `${pendingCount} ${pendingCount === 1 ? 'proposal is' : 'proposals are'} waiting for your reply`
                : `${proposals.length} ${proposals.length === 1 ? 'proposal' : 'proposals'} · all caught up`}
            </p>
            <ul className="companions-inbox-list" role="list">
              {proposals.map((proposal) => {
                const status = proposal.status.toLowerCase();
                const pending = status === 'pending';
                const accepting = busy?.id === proposal.id && busy.decision === 'accept';
                const declining = busy?.id === proposal.id && busy.decision === 'reject';

                return (
                  <li key={proposal.id} className="companions-inbox-item" data-status={status}>
                    <div className="companions-inbox-top">
                      <div className="companions-inbox-meta">
                        <span className="companions-inbox-mark" aria-hidden="true">
                          <UserRound size={16} strokeWidth={2.1} />
                        </span>
                        <Badge dot>{titleCase(proposal.status)}</Badge>
                      </div>
                      <span className="companions-inbox-time">
                        <Clock size={13} strokeWidth={2.1} aria-hidden="true" />
                        Sent {formatDateTime(proposal.createdAt)}
                      </span>
                    </div>

                    <p className="companions-inbox-message">{proposal.message}</p>

                    {proposal.respondedAt || pending ? (
                      <div className="companions-inbox-foot">
                        <span className="companions-inbox-dates">
                          {proposal.respondedAt
                            ? `Answered ${formatDateTime(proposal.respondedAt)}`
                            : 'Awaiting your decision'}
                        </span>
                        {pending ? (
                          <div className="companions-inbox-actions">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="companions-btn-danger"
                              icon={<X size={16} strokeWidth={2.2} aria-hidden="true" />}
                              loading={declining}
                              disabled={Boolean(busy)}
                              onClick={() => void decide(proposal, 'reject')}
                              aria-label="Decline proposal"
                            >
                              Decline
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              icon={<Check size={16} strokeWidth={2.3} aria-hidden="true" />}
                              loading={accepting}
                              disabled={Boolean(busy)}
                              onClick={() => void decide(proposal, 'accept')}
                              aria-label="Accept proposal and add traveller to the group"
                            >
                              Accept
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </Modal>
  );
}
