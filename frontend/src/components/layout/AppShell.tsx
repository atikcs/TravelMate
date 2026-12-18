import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  Bus,
  ChevronDown,
  Compass,
  House,
  LogOut,
  Luggage,
  Map,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppLink, useAppNavigate } from '../ui/AppLink';
import { Avatar } from '../ui/Avatar';
import { BrandMark } from './BrandMark';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/tours', label: 'Tours', icon: Map },
  { to: '/custom-tours', label: 'Custom tours', icon: Compass },
  { to: '/transport', label: 'Transport', icon: Bus },
  { to: '/companions', label: 'Companions', icon: Users },
  { to: '/trips', label: 'Trips', icon: Luggage },
];

const MOBILE_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/tours', label: 'Tours', icon: Map },
  { to: '/transport', label: 'Transport', icon: Bus },
  { to: '/companions', label: 'Companions', icon: Users },
  { to: '/trips', label: 'Trips', icon: Luggage },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useAppNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  async function handleSignOut() {
    setMenuOpen(false);
    await logout();
    toast.info('You have been signed out.');
    navigate('/login', { replace: true });
  }

  const displayName = user?.fullName || 'Traveler';

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="app-frame">
        <header className="topbar">
          <div className="container topbar-inner">
            <AppLink to="/" className="brand" aria-label="TravelMate home">
              <BrandMark />
              <span className="brand-word">
                Travel<span className="brand-accent">Mate</span>
              </span>
            </AppLink>

            <nav className="topbar-nav" aria-label="Primary">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <AppLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className="nav-pill"
                  >
                    <Icon size={16} strokeWidth={2} aria-hidden="true" />
                    {item.label}
                  </AppLink>
                );
              })}
            </nav>

            <div className="topbar-actions">
              <div className="profile-menu" ref={menuRef}>
                <button
                  ref={triggerRef}
                  type="button"
                  className="profile-trigger"
                  aria-label={`Account menu for ${displayName}`}
                  aria-expanded={menuOpen}
                  aria-controls="profile-popover"
                  aria-haspopup="true"
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <Avatar
                    name={displayName}
                    src={user?.profileImageUrl}
                    size="sm"
                  />
                  <span className="profile-name">{displayName}</span>
                  <ChevronDown size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>

                {menuOpen ? (
                  <div id="profile-popover" className="profile-popover">
                    <div className="profile-popover-head">
                      <Avatar
                        name={displayName}
                        src={user?.profileImageUrl}
                        size="md"
                      />
                      <div className="profile-head-copy">
                        <strong>{displayName}</strong>
                        <span className="profile-email">{user?.email}</span>
                      </div>
                    </div>

                    <p className="menu-label">Account</p>
                    <AppLink to="/profile" className="menu-item">
                      <UserRound size={17} strokeWidth={2} aria-hidden="true" />
                      Profile &amp; preferences
                    </AppLink>
                    <AppLink to="/trips" className="menu-item">
                      <Luggage size={17} strokeWidth={2} aria-hidden="true" />
                      My trips
                    </AppLink>

                    <div className="menu-divider" role="separator" />

                    <button
                      type="button"
                      className="menu-item menu-item-danger"
                      onClick={handleSignOut}
                    >
                      <LogOut size={17} strokeWidth={2} aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main id="main-content" className="main-content" tabIndex={-1}>
          <Outlet />
        </main>

        <nav className="mobile-nav" aria-label="Mobile primary">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <AppLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="mobile-nav-item"
              >
                <Icon size={20} strokeWidth={2} aria-hidden="true" />
                <span>{item.label}</span>
              </AppLink>
            );
          })}
        </nav>
      </div>
    </>
  );
}
