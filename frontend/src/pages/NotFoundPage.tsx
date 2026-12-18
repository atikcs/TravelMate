import { ArrowLeft, Compass } from 'lucide-react';
import { BrandMark } from '../components/layout/BrandMark';
import { AppLink, useAppNavigate } from '../components/ui/AppLink';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useAppNavigate();

  return (
    <div className="app-frame">
      <main id="main-content" className="main-content">
        <div
          className="container page"
          style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}
        >
          <section
            className="empty-state"
            aria-labelledby="not-found-title"
            style={{ width: 'min(100%, 42rem)' }}
          >
            <BrandMark size={64} />
            <p className="eyebrow">Error 404 · Off the map</p>
            <h1 id="not-found-title" className="empty-state-title">
              This route wandered off the map
            </h1>
            <p className="empty-state-desc">
              The page you were looking for doesn&apos;t exist or has moved to a new stop. Let&apos;s
              get you back on the road.
            </p>
            <div className="empty-state-action">
              <AppLink
                to={isAuthenticated ? '/' : '/login'}
                className="btn btn-primary btn-md"
              >
                <Compass size={16} strokeWidth={2.2} aria-hidden="true" />
                {isAuthenticated ? 'Back to home' : 'Go to sign in'}
              </AppLink>
              <Button
                variant="secondary"
                size="md"
                icon={<ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />}
                onClick={() => navigate(-1, { direction: 'back' })}
              >
                Go back
              </Button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
