import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { CalendarDays, CircleAlert, LogOut, UserMinus, Users } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { ApiError, companionsApi } from '../../lib/api';
import { formatDate, formatDateRange, titleCase } from '../../lib/format';
import type { TravelGroup } from '../../lib/types';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { crewProgress, errorMessage } from './utils';

export interface GroupModalProps {
  groupId: string;
  /** Shown in the dialog title while the group loads. */
  fallbackDestination?: string;
  currentUserId: string;
  onClose: () => void;
  /** Called after membership changes so lists can refetch. */
  onChanged: () => void;
}

interface GroupLoadError {
  message: string;
  status: number | null;
}

/** Trip group roster: members can leave, the owner can remove other travellers. */
export function GroupModal({
  groupId,
  fallbackDestination,
  currentUserId,
  onClose,
  onChanged,
}: GroupModalProps) {
  const toast = useToast();
  const [group, setGroup] = useState<TravelGroup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<GroupLoadError | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const id = ++seq.current;
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await companionsApi.getGroup(groupId);
        if (id !== seq.current) return;
        setGroup(data);
        setLoading(false);
        setError(null);
      } catch (err) {
        if (id !== seq.current) return;
        setLoading(false);
        if (!silent) {
          setError({
            message: errorMessage(err),
            status: err instanceof ApiError ? err.status : null,
          });
        }
      }
    },
    [groupId],
  );

  useEffect(() => {
    void load();
    return () => {
      seq.current += 1;
    };
  }, [load]);

  const isOwner = group ? group.ownerId === currentUserId : false;
  const isMember = Boolean(group?.members.some((member) => member.userId === currentUserId));
  const canLeave = Boolean(group && !isOwner && isMember);
  const progress = group ? crewProgress(group.memberCount, group.maxMembers) : 0;

  const handleLeave = async () => {
    if (busy) return;
    setBusy('leave');
    setActionError(null);
    try {
      await companionsApi.leaveGroup(groupId);
      toast.success('You left the group — your seat is open again.');
      onChanged();
      onClose();
    } catch (err) {
      const message = errorMessage(err);
      setActionError(message);
      toast.error(message);
      setConfirmLeave(false);
    } finally {
      setBusy((current) => (current === 'leave' ? null : current));
    }
  };

  const handleRemove = async (userId: string) => {
    if (busy) return;
    setBusy(userId);
    setActionError(null);
    try {
      await companionsApi.removeMember(groupId, userId);
      toast.success('Traveller removed from the group.');
      setConfirmRemoveId(null);
      onChanged();
      await load(true);
    } catch (err) {
      const message = errorMessage(err);
      setActionError(message);
      toast.error(message);
    } finally {
      setBusy((current) => (current === userId ? null : current));
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      eyebrow="Trip group"
      title={group?.destination || fallbackDestination || 'Trip group'}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={Boolean(busy)}>
            Close
          </Button>
          {canLeave ? (
            confirmLeave ? (
              <>
                <Button
                  variant="ghost"
                  onClick={() => setConfirmLeave(false)}
                  disabled={Boolean(busy)}
                >
                  Stay
                </Button>
                <Button
                  variant="danger"
                  onClick={() => void handleLeave()}
                  loading={busy === 'leave'}
                  icon={<LogOut size={16} strokeWidth={2.1} aria-hidden="true" />}
                >
                  Confirm leave
                </Button>
              </>
            ) : (
              <Button
                variant="secondary"
                onClick={() => setConfirmLeave(true)}
                disabled={Boolean(busy)}
                icon={<LogOut size={16} strokeWidth={2.1} aria-hidden="true" />}
              >
                Leave group
              </Button>
            )
          ) : null}
        </>
      }
    >
      {loading && !group ? (
        <div className="companions-form" aria-busy="true" aria-live="polite">
          <span className="sr-only">Loading group…</span>
          <Skeleton variant="text" width="42%" height="1.2rem" />
          <Skeleton variant="text" width="68%" />
          <Skeleton variant="text" width="100%" height="0.6rem" />
          {[0, 1].map((row) => (
            <div key={row} className="companions-member" aria-hidden="true">
              <Skeleton variant="circle" />
              <div className="companions-member-copy">
                <Skeleton variant="text" width="58%" />
                <Skeleton variant="text" width="34%" />
              </div>
            </div>
          ))}
        </div>
      ) : error && !group ? (
        <div className="companions-modal-state" role="alert">
          <span className="companions-state-icon" aria-hidden="true">
            <CircleAlert size={26} strokeWidth={1.8} />
          </span>
          <h3>{error.status === 403 ? 'Members only' : 'Couldn’t load this group'}</h3>
          <p>
            {error.status === 403
              ? 'Only travellers in this group can see the crew list. Send a request to join — once the host accepts, everyone shows up here.'
              : error.message}
          </p>
          {error.status !== 403 ? (
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          ) : null}
        </div>
      ) : group ? (
        <div className="companions-form">
          {actionError ? (
            <p className="companions-form-alert" role="alert">
              <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>{actionError}</span>
            </p>
          ) : null}

          <div className="companions-group-summary">
            <div className="companions-summary-facts">
              <span>
                <CalendarDays size={15} strokeWidth={2.1} aria-hidden="true" />
                {formatDateRange(group.date)}
              </span>
              <span>
                <Users size={15} strokeWidth={2.1} aria-hidden="true" />
                {group.memberCount} of {group.maxMembers} travellers
              </span>
            </div>
            <div
              className="progress"
              data-tone="sage"
              role="progressbar"
              aria-label={`${group.memberCount} of ${group.maxMembers} travellers joined`}
              aria-valuemin={0}
              aria-valuemax={group.maxMembers}
              aria-valuenow={group.memberCount}
            >
              <span style={{ '--progress': `${progress}%` } as CSSProperties} />
            </div>
            <p className="companions-hint">
              {isOwner
                ? 'You’re hosting. Remove someone if plans change, or delete the trip to close the group — owners stay in the group.'
                : 'Leaving frees your seat for someone else. You can ask to join again later if there’s room.'}
            </p>
          </div>

          {confirmLeave ? (
            <p className="companions-confirm-note" role="status">
              Leave this group and free your seat? The host will see that you left.
            </p>
          ) : null}

          <div>
            <div className="companions-group-head">
              <h3>Who’s coming</h3>
              <span className="muted">
                {group.memberCount} joined{group.maxMembers > group.memberCount ? ' · seats open' : ''}
              </span>
            </div>
            <ul className="companions-members" role="list">
              {group.members.map((member) => {
                const label = member.email || 'Traveller';
                const isMe = member.userId === currentUserId;
                const memberIsOwner = member.role.toLowerCase() === 'owner';
                const removing = busy === member.userId;
                const canRemove = isOwner && !isMe && !memberIsOwner;

                return (
                  <li key={member.id} className="companions-member">
                    <Avatar name={label} size="md" />
                    <div className="companions-member-copy">
                      <div className="companions-member-name-row">
                        <span className="companions-member-email">{label}</span>
                        {isMe ? <Badge tone="ink">You</Badge> : null}
                        <Badge tone={memberIsOwner ? 'accent' : 'neutral'}>
                          {titleCase(member.role)}
                        </Badge>
                      </div>
                      <span className="companions-member-joined">
                        Joined {formatDate(member.joinedAt)}
                      </span>
                    </div>
                    {canRemove ? (
                      confirmRemoveId === member.userId ? (
                        <div className="companions-member-confirm">
                          <Button
                            variant="danger"
                            size="sm"
                            loading={removing}
                            onClick={() => void handleRemove(member.userId)}
                            disabled={Boolean(busy) && !removing}
                            aria-label={`Confirm removing ${label}`}
                          >
                            Remove
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmRemoveId(null)}
                            disabled={removing}
                          >
                            Keep
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="companions-btn-danger"
                          icon={<UserMinus size={16} strokeWidth={2.1} aria-hidden="true" />}
                          onClick={() => setConfirmRemoveId(member.userId)}
                          disabled={Boolean(busy)}
                          aria-label={`Remove ${label} from the group`}
                        >
                          Remove
                        </Button>
                      )
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
