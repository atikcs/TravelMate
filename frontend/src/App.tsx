import { lazy, Suspense, ViewTransition } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { PageLoader } from './components/layout/PageLoader';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const ToursPage = lazy(() => import('./pages/ToursPage'));
const TourDetailPage = lazy(() => import('./pages/TourDetailPage'));
const CustomToursPage = lazy(() => import('./pages/CustomToursPage'));
const TransportPage = lazy(() => import('./pages/TransportPage'));
const CompanionsPage = lazy(() => import('./pages/CompanionsPage'));
const TripsPage = lazy(() => import('./pages/TripsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ViewTransition>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="tours" element={<ToursPage />} />
              <Route path="tours/:id" element={<TourDetailPage />} />
              <Route path="custom-tours" element={<CustomToursPage />} />
              <Route path="transport" element={<TransportPage />} />
              <Route path="companions" element={<CompanionsPage />} />
              <Route path="trips" element={<TripsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </ViewTransition>
    </Suspense>
  );
}
