import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './providers/AuthProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { ErrorState, LoadingState } from '../components/common/StateViews';
import { LoginPage } from '../pages/LoginPage';
import { SignupPage } from '../pages/SignupPage';
import { LandingPage } from '../pages/LandingPage';
import { DashboardPage } from '../pages/DashboardPage';
import { CreateEventPage } from '../pages/CreateEventPage';
import { JoinEventPage } from '../pages/JoinEventPage';
import { EventDashboardPage } from '../pages/EventDashboardPage';
import { WishlistPage } from '../pages/WishlistPage';
import { DrawPage } from '../pages/DrawPage';
import { MyAssignmentPage } from '../pages/MyAssignmentPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <DirectionShell compact>
        <LoadingState message="Checking your session…" />
      </DirectionShell>
    );
  }

  if (!user) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }

  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <DirectionShell compact backTo="/dashboard" backLabel="Back to dashboard">
      <ErrorState
        title="Page not found"
        message="We could not find that Secret Santa page."
        action={
          <Link to="/dashboard" className="underline text-sm font-semibold">
            Return to dashboard
          </Link>
        }
      />
    </DirectionShell>
  );
}

function HomeRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <DirectionShell compact>
        <LoadingState message="Checking your session…" />
      </DirectionShell>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <LandingPage />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/create-event"
          element={
            <RequireAuth>
              <CreateEventPage />
            </RequireAuth>
          }
        />

        <Route path="/join" element={<JoinEventPage />} />
        <Route path="/join/:inviteCode" element={<JoinEventPage />} />

        <Route
          path="/events"
          element={
            <RequireAuth>
              <EventDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/events/:eventId"
          element={
            <RequireAuth>
              <EventDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/wishlists"
          element={
            <RequireAuth>
              <WishlistPage />
            </RequireAuth>
          }
        />
        <Route
          path="/events/:eventId/wishlist"
          element={
            <RequireAuth>
              <WishlistPage />
            </RequireAuth>
          }
        />
        <Route
          path="/events/:eventId/draw"
          element={
            <RequireAuth>
              <DrawPage />
            </RequireAuth>
          }
        />
        <Route
          path="/events/:eventId/my-assignment"
          element={
            <RequireAuth>
              <MyAssignmentPage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
