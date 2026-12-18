import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
  ViewTransition,
  type FormEvent,
} from 'react';
import {
  Compass,
  Luggage,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { ApplyModal, type ApplyTarget } from '../components/companions/ApplyModal';
import { GroupModal } from '../components/companions/GroupModal';
import { InboxModal } from '../components/companions/InboxModal';
import { MatchCard } from '../components/companions/MatchCard';
import { ProposalCard } from '../components/companions/ProposalCard';
import { RequestCard } from '../components/companions/RequestCard';
import { RequestFormModal } from '../components/companions/RequestFormModal';
import { errorMessage } from '../components/companions/utils';
import { AppLink } from '../components/ui/AppLink';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Field, Input } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { companionsApi } from '../lib/api';
import { todayISO } from '../lib/format';
import type { TravelMatch, TravelProposal, TravelRequest } from '../lib/types';
import '../styles/companions.css';

type TabId = 'explore' | 'mine' | 'matches' | 'proposals';

const TAB_LABELS: Record<TabId, string> = {
  explore: 'Explore trips',
  mine: 'My trips',
  matches: 'Matches',
  proposals: 'My proposals',
};

interface ExploreFilters {
  destination: string;
  date: string;
  openOnly: boolean;
}

const DEFAULT_FILTERS: ExploreFilters = { destination: '', date: '', openOnly: true };

type ModalState =
  | null
  | { kind: 'request'; editing: TravelRequest | null }
  | { kind: 'apply'; target: ApplyTarget }
  | { kind: 'group'; groupId: string; destination: string }
  | { kind: 'inbox'; request: TravelRequest }
  | { kind: 'delete'; request: TravelRequest };

interface AsyncState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

/** List loader with a request sequence guard so stale responses are ignored. */
function useAsyncData<T>(initial: T) {
  const [state, setState] = useState<AsyncState<T>>({ data: initial, loading: true, error: null });
  const seq = useRef(0);

  useEffect(
    () => () => {
      seq.current += 1;
    },
    [],
  );

  const run = useCallback(async (load: () => Promise<T>): Promise<T | null> => {
    const id = ++seq.current;
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const data = await load();
      if (id === seq.current) setState({ data, loading: false, error: null });
      return data;
    } catch (err) {
      if (id === seq.current) {
        setState((current) => ({ ...current, loading: false, error: errorMessage(err) }));
      }
      return null;
    }
  }, []);

  return { ...state, run };
}

function tabCount(resource: { data: unknown[]; loading: boolean; error: string | null }) {
  if (resource.error) return undefined;
  if (resource.loading && resource.data.length === 0) return undefined;
  return resource.data.length;
}

function LoadingGrid({ count, label }: { count: number; label: string }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="companions-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="companions-skeleton-card">
            <Skeleton variant="card" className="companions-skeleton-media" />
            <div className="companions-skeleton-body">
              <Skeleton variant="text" width="62%" height="1.25rem" />
              <Skeleton variant="text" width="42%" />
              <Skeleton variant="text" width="92%" />
              <Skeleton variant="text" width="70%" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LoadingList({ count, label }: { count: number; label: string }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="companions-proposals" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="companions-skeleton-row">
            <Skeleton variant="circle" />
            <div className="companions-skeleton-row-copy">
              <Skeleton variant="text" width="52%" />
              <Skeleton variant="text" width="84%" />
              <Skeleton variant="text" width="36%" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="companions-error" role="alert">
      <span className="companions-error-icon" aria-hidden="true">
        <TriangleAlert size={22} strokeWidth={1.9} />
      </span>
      <div className="companions-error-copy">
        <h3>Couldn’t load this just now</h3>
        <p>{message}</p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        icon={<RefreshCw size={16} strokeWidth={2.1} aria-hidden="true" />}
        onClick={onRetry}
      >
        Try again
      </Button>
    </div>
  );
}

function RefreshButton({
  label,
  loading,
  onClick,
}: {
  label: string;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      icon={<RefreshCw size={16} strokeWidth={2.1} aria-hidden="true" />}
      loading={loading}
      onClick={onClick}
      aria-label={label}
    >
      Refresh
    </Button>
  );
}

export default function CompanionsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const myId = user?.id ?? '';
  const today = todayISO();

  const [tab, setTab] = useState<TabId>('explore');
  const [draft, setDraft] = useState<ExploreFilters>({ ...DEFAULT_FILTERS });
  const [applied, setApplied] = useState<ExploreFilters>({ ...DEFAULT_FILTERS });
  const [modal, setModal] = useState<ModalState>(null);
  const [deleting, setDeleting] = useState(false);

  const explore = useAsyncData<TravelRequest[]>([]);
  const mine = useAsyncData<TravelRequest[]>([]);
  const matches = useAsyncData<TravelMatch[]>([]);
  const proposals = useAsyncData<TravelProposal[]>([]);

  const { run: runExplore } = explore;
  const { run: runMine } = mine;
  const { run: runMatches } = matches;
  const { run: runProposals } = proposals;

  const loadExplore = useCallback(
    () =>
      runExplore(() =>
        companionsApi.listRequests({
          destination: applied.destination.trim() || undefined,
          date: applied.date || undefined,
          openOnly: applied.openOnly,
        }),
      ),
    [runExplore, applied],
  );
  const loadMine = useCallback(() => runMine(() => companionsApi.myRequests()), [runMine]);
  const loadMatches = useCallback(() => runMatches(() => companionsApi.matches({})), [runMatches]);
  const loadProposals = useCallback(
    () => runProposals(() => companionsApi.myProposals()),
    [runProposals],
  );

  // Fetch the active tab's list whenever it opens (or Explore's applied filters change).
  useEffect(() => {
    if (tab === 'explore') void loadExplore();
    else if (tab === 'mine') void loadMine();
    else if (tab === 'matches') void loadMatches();
    else void loadProposals();
  }, [tab, loadExplore, loadMine, loadMatches, loadProposals]);

  const refreshActive = useCallback(async (): Promise<void> => {
    if (tab === 'explore') await loadExplore();
    else if (tab === 'mine') await loadMine();
    else if (tab === 'matches') await loadMatches();
    else await loadProposals();
  }, [tab, loadExplore, loadMine, loadMatches, loadProposals]);

  const closeModal = useCallback(() => setModal(null), []);
  const openCreate = useCallback(() => setModal({ kind: 'request', editing: null }), []);
  const openEdit = useCallback(
    (request: TravelRequest) => setModal({ kind: 'request', editing: request }),
    [],
  );
  const openDelete = useCallback(
    (request: TravelRequest) => setModal({ kind: 'delete', request }),
    [],
  );
  const openInbox = useCallback(
    (request: TravelRequest) => setModal({ kind: 'inbox', request }),
    [],
  );
  const openApply = useCallback(
    (target: ApplyTarget) => setModal({ kind: 'apply', target }),
    [],
  );
  const handleViewGroup = useCallback(
    (groupId: string, destination: string) =>
      setModal({ kind: 'group', groupId, destination }),
    [],
  );
  const handleProposalGroup = useCallback(
    (groupId: string) => setModal({ kind: 'group', groupId, destination: '' }),
    [],
  );
  const handleMembershipChanged = useCallback(() => {
    void refreshActive();
  }, [refreshActive]);

  const handleSaved = useCallback(() => {
    setModal(null);
    void refreshActive();
  }, [refreshActive]);

  const handleApplied = useCallback(() => {
    setModal(null);
    void refreshActive();
  }, [refreshActive]);

  const handleDelete = async () => {
    if (modal?.kind !== 'delete' || deleting) return;
    const request = modal.request;
    setDeleting(true);
    try {
      await companionsApi.deleteRequest(request.id);
      toast.success(`Deleted the ${request.destination} trip.`);
      setModal(null);
      await refreshActive();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleTabChange = (id: string) => {
    startTransition(() => setTab(id as TabId));
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: ExploreFilters = {
      destination: draft.destination.trim(),
      date: draft.date,
      openOnly: draft.openOnly,
    };
    setDraft(next);
    setApplied(next);
  };

  const toggleOpenOnly = () => {
    const next: ExploreFilters = { ...draft, openOnly: !draft.openOnly };
    setDraft(next);
    setApplied(next);
  };

  const clearFilters = () => {
    const next: ExploreFilters = { ...DEFAULT_FILTERS };
    setDraft(next);
    setApplied(next);
  };

  const appliedActive =
    applied.destination !== '' || applied.date !== '' || !applied.openOnly;
  const showClear =
    appliedActive ||
    draft.destination.trim() !== '' ||
    draft.date !== '' ||
    !draft.openOnly;

  const tabItems: TabItem[] = [
    { id: 'explore', label: 'Explore', icon: Compass, count: tabCount(explore) },
    { id: 'mine', label: 'My trips', icon: Luggage, count: tabCount(mine) },
    { id: 'matches', label: 'Matches', icon: Sparkles, count: tabCount(matches) },
    { id: 'proposals', label: 'My proposals', icon: Send, count: tabCount(proposals) },
  ];

  const exploreCountLabel = explore.error
    ? 'Couldn’t load trips right now'
    : explore.loading && explore.data.length === 0
      ? 'Looking for trips…'
      : `${explore.data.length} ${explore.data.length === 1 ? 'trip' : 'trips'} ${
          applied.openOnly ? 'open for companions' : 'on the board'
        }`;

  const explorePanel = (
    <div className="companions-panel-body">
      <form className="companions-filters" role="search" aria-label="Filter trips" onSubmit={handleSearch}>
        <Field label="Destination" htmlFor="companions-filter-destination">
          <div className="companions-input-wrap">
            <Search size={17} strokeWidth={2} aria-hidden="true" className="companions-input-icon" />
            <Input
              id="companions-filter-destination"
              type="search"
              className="companions-input-with-icon"
              value={draft.destination}
              onChange={(event) =>
                setDraft((current) => ({ ...current, destination: event.target.value }))
              }
              placeholder="Kyoto, Sylhet, Lisbon…"
              autoComplete="off"
            />
          </div>
        </Field>

        <Field label="Date" htmlFor="companions-filter-date">
          <Input
            id="companions-filter-date"
            type="date"
            min={today}
            value={draft.date}
            onChange={(event) =>
              setDraft((current) => ({ ...current, date: event.target.value }))
            }
          />
        </Field>

        <div className="companions-filter-actions">
          <button
            type="button"
            className="companions-toggle"
            aria-pressed={draft.openOnly}
            onClick={toggleOpenOnly}
          >
            <span className="companions-toggle-track" aria-hidden="true">
              <span className="companions-toggle-thumb" />
            </span>
            <span>Open only</span>
          </button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            icon={<Search size={16} strokeWidth={2.1} aria-hidden="true" />}
          >
            Find trips
          </Button>
          {showClear ? (
            <Button variant="ghost" size="md" onClick={clearFilters}>
              Clear
            </Button>
          ) : null}
        </div>
      </form>

      <div className="companions-results-head">
        <div>
          <h2 className="companions-panel-title">Ways to go together</h2>
          <p className="companions-results-count" aria-live="polite">
            {exploreCountLabel}
          </p>
        </div>
        <RefreshButton
          label="Refresh trips"
          loading={explore.loading && explore.data.length > 0}
          onClick={() => void loadExplore()}
        />
      </div>

      {explore.loading && explore.data.length === 0 ? (
        <LoadingGrid count={6} label="Loading trips" />
      ) : explore.error ? (
        <ErrorPanel message={explore.error} onRetry={() => void loadExplore()} />
      ) : explore.data.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={appliedActive ? 'No trips match those filters' : 'No trips on the board yet'}
          description={
            appliedActive
              ? 'Try a nearby destination or a different date — or post the trip yourself and let companions find you.'
              : 'Be the first to post a trip and open a group. Travellers heading the same way can ask to join.'
          }
          action={
            <>
              <Button
                variant="primary"
                icon={<Plus size={17} strokeWidth={2.2} aria-hidden="true" />}
                onClick={openCreate}
              >
                Create trip
              </Button>
              {appliedActive ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </>
          }
        />
      ) : (
        <ul className="companions-grid" role="list">
          {explore.data.map((request, index) => (
            <li key={request.id}>
              <RequestCard
                request={request}
                index={index}
                isOwner={request.userId === myId}
                onApply={openApply}
                onViewGroup={handleViewGroup}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const minePanel = (
    <div className="companions-panel-body">
      <div className="companions-results-head">
        <div>
          <h2 className="companions-panel-title">Trips you’re hosting</h2>
          <p className="muted">
            Edit the plan, answer proposals, or open the group to see who’s coming.
          </p>
        </div>
        <RefreshButton
          label="Refresh your trips"
          loading={mine.loading && mine.data.length > 0}
          onClick={() => void loadMine()}
        />
      </div>

      {mine.loading && mine.data.length === 0 ? (
        <LoadingGrid count={3} label="Loading your trips" />
      ) : mine.error ? (
        <ErrorPanel message={mine.error} onRetry={() => void loadMine()} />
      ) : mine.data.length === 0 ? (
        <EmptyState
          icon={Luggage}
          title="No trips posted yet"
          description="Start a trip to open a group, collect proposals, and let matching find companions heading the same way."
          action={
            <Button
              variant="primary"
              icon={<Plus size={17} strokeWidth={2.2} aria-hidden="true" />}
              onClick={openCreate}
            >
              Create trip
            </Button>
          }
        />
      ) : (
        <ul className="companions-grid" role="list">
          {mine.data.map((request, index) => (
            <li key={request.id}>
              <RequestCard
                request={request}
                index={index}
                isOwner
                onViewGroup={handleViewGroup}
                onEdit={openEdit}
                onDelete={openDelete}
                onInbox={openInbox}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const matchesPanel = (
    <div className="companions-panel-body">
      <div className="companions-results-head">
        <div>
          <h2 className="companions-panel-title">Companions who fit</h2>
          <p className="muted">
            Scored from the trips you’ve posted, your travel preferences, and a week of date
            flexibility.
          </p>
        </div>
        <RefreshButton
          label="Refresh matches"
          loading={matches.loading && matches.data.length > 0}
          onClick={() => void loadMatches()}
        />
      </div>

      {matches.loading && matches.data.length === 0 ? (
        <LoadingGrid count={4} label="Finding matches" />
      ) : matches.error ? (
        <ErrorPanel message={matches.error} onRetry={() => void loadMatches()} />
      ) : matches.data.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No matches just yet"
          description="Matching looks at the trips you’ve posted and the destination on your travel preferences, then checks open trips for the same place, overlapping or nearby dates (within 7 days) and a similar budget. Post a trip or add a preferred destination in your profile, then check back."
          action={
            <>
              <Button
                variant="primary"
                icon={<Plus size={17} strokeWidth={2.2} aria-hidden="true" />}
                onClick={openCreate}
              >
                Create trip
              </Button>
              <AppLink to="/profile" className="btn btn-secondary btn-md">
                Travel preferences
              </AppLink>
            </>
          }
        />
      ) : (
        <ul className="companions-matches" role="list">
          {matches.data.map((match, index) => (
            <li key={match.id}>
              <MatchCard match={match} index={index} onApply={openApply} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  // Destination lookup for proposal cards, reusing lists that are already loaded.
  const tripNames = new Map<string, string>();
  for (const request of explore.data) tripNames.set(request.id, request.destination);
  for (const request of mine.data) tripNames.set(request.id, request.destination);
  for (const match of matches.data) tripNames.set(match.id, match.destination);

  const proposalsPanel = (
    <div className="companions-panel-body">
      <div className="companions-results-head">
        <div>
          <h2 className="companions-panel-title">Proposals you’ve sent</h2>
          <p className="muted">Every note you’ve sent to a host, and where it stands.</p>
        </div>
        <RefreshButton
          label="Refresh your proposals"
          loading={proposals.loading && proposals.data.length > 0}
          onClick={() => void loadProposals()}
        />
      </div>

      {proposals.loading && proposals.data.length === 0 ? (
        <LoadingList count={3} label="Loading your proposals" />
      ) : proposals.error ? (
        <ErrorPanel message={proposals.error} onRetry={() => void loadProposals()} />
      ) : proposals.data.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No proposals sent yet"
          description="Found a trip in Explore or Matches that feels right? Send the host a short note — your proposals and their replies will live here."
          action={
            <Button
              variant="primary"
              icon={<Compass size={17} strokeWidth={2.1} aria-hidden="true" />}
              onClick={() => handleTabChange('explore')}
            >
              Browse trips
            </Button>
          }
        />
      ) : (
        <ul className="companions-proposals" role="list">
          {proposals.data.map((proposal) => (
            <li key={proposal.id}>
              <ProposalCard
                proposal={proposal}
                destination={tripNames.get(proposal.travelRequestId)}
                onViewGroup={handleProposalGroup}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  let activePanel = explorePanel;
  if (tab === 'mine') activePanel = minePanel;
  else if (tab === 'matches') activePanel = matchesPanel;
  else if (tab === 'proposals') activePanel = proposalsPanel;

  return (
    <div className="container page companions-page">
      <PageHeader
        eyebrow="Travel companions"
        title="Better places, shared."
        description="Post the trip you’re dreaming about, find travellers heading the same way, and turn a plan into a crew."
        actions={
          <Button
            variant="primary"
            size="lg"
            icon={<Plus size={18} strokeWidth={2.2} aria-hidden="true" />}
            onClick={openCreate}
          >
            Create trip
          </Button>
        }
      />

      <div className="companions-tabs-row">
        <Tabs
          items={tabItems}
          value={tab}
          onChange={handleTabChange}
          ariaLabel="Travel companion sections"
        />
        <span className="companions-route-doodle" aria-hidden="true" />
      </div>

      <ViewTransition
        key={tab}
        enter="companions-tab-in"
        exit="companions-tab-out"
        default="none"
      >
        <section className="companions-panel" role="tabpanel" aria-label={TAB_LABELS[tab]}>
          {activePanel}
        </section>
      </ViewTransition>

      {modal?.kind === 'request' ? (
        <RequestFormModal editing={modal.editing} onClose={closeModal} onSaved={handleSaved} />
      ) : null}

      {modal?.kind === 'apply' ? (
        <ApplyModal target={modal.target} onClose={closeModal} onApplied={handleApplied} />
      ) : null}

      {modal?.kind === 'group' ? (
        <GroupModal
          groupId={modal.groupId}
          fallbackDestination={modal.destination}
          currentUserId={myId}
          onClose={closeModal}
          onChanged={handleMembershipChanged}
        />
      ) : null}

      {modal?.kind === 'inbox' ? (
        <InboxModal request={modal.request} onClose={closeModal} onChanged={refreshActive} />
      ) : null}

      {modal?.kind === 'delete' ? (
        <Modal
          open
          onClose={() => {
            if (!deleting) setModal(null);
          }}
          eyebrow="My trips"
          title={`Delete the ${modal.request.destination} trip?`}
          size="sm"
          footer={
            <>
              <Button variant="ghost" onClick={() => setModal(null)} disabled={deleting}>
                Keep trip
              </Button>
              <Button
                variant="danger"
                loading={deleting}
                icon={<Trash2 size={16} strokeWidth={2.1} aria-hidden="true" />}
                onClick={() => void handleDelete()}
              >
                Delete trip
              </Button>
            </>
          }
        >
          <p className="companions-confirm-copy">
            This removes the travel request, its group and every proposal attached to it. This
            can’t be undone.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
