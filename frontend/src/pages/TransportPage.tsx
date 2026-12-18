import { useMemo, useState } from 'react';
import { Search, Settings2, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import { FindRideTab } from '../components/transport/FindRideTab';
import { ManageTab } from '../components/transport/ManageTab';
import { MyBookingsTab } from '../components/transport/MyBookingsTab';
import '../styles/transport.css';

type TabId = 'find' | 'bookings' | 'manage';

const TAB_LABELS: Record<TabId, string> = {
  find: 'Find a ride',
  bookings: 'My bookings',
  manage: 'Manage inventory',
};

export default function TransportPage() {
  const { isOperator } = useAuth();
  const [tab, setTab] = useState<TabId>('find');
  const activeTab: TabId = tab === 'manage' && !isOperator ? 'find' : tab;

  const items = useMemo<TabItem[]>(() => {
    const base: TabItem[] = [
      { id: 'find', label: 'Find a ride', icon: Search },
      { id: 'bookings', label: 'My bookings', icon: Ticket },
    ];
    if (isOperator) {
      base.push({ id: 'manage', label: 'Manage', icon: Settings2 });
    }
    return base;
  }, [isOperator]);

  return (
    <div className="container page tp-page">
      <PageHeader
        eyebrow="Bus & train"
        title={
          <>
            Every departure, <em className="tp-title-accent">in one place.</em>
          </>
        }
        description="Search routes across the country, pick your seat from the cabin map, and keep every ticket and booking reference together."
      />

      <div className="tp-tabs-row">
        <Tabs
          items={items}
          value={activeTab}
          onChange={(id) => setTab(id as TabId)}
          ariaLabel="Transport sections"
        />
      </div>

      <div className="tp-panel" role="tabpanel" aria-label={TAB_LABELS[activeTab]}>
        {activeTab === 'find' ? <FindRideTab /> : null}
        {activeTab === 'bookings' ? <MyBookingsTab onBrowse={() => setTab('find')} /> : null}
        {activeTab === 'manage' && isOperator ? <ManageTab /> : null}
      </div>
    </div>
  );
}
