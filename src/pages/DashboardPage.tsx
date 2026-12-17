import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { ErrorState, LoadingState } from '../components/common/StateViews';
import { AtelierDashboard } from '../components/events/dashboard/AtelierDashboard';
import { WorkshopDashboard } from '../components/events/dashboard/WorkshopDashboard';
import { StorybookDashboard } from '../components/events/dashboard/StorybookDashboard';
import { eventService, wishlistService } from '../services';
import type { Event, Wishlist } from '../types';
import { isEventRegistrationClosed } from '../utils/format';

export function DashboardPage() {
  const { user } = useAuth();
  const { direction } = useDirection();
  const [events, setEvents] = useState<Event[]>([]);
  const [primaryWishlist, setPrimaryWishlist] = useState<Wishlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const evList = await eventService.getEvents();
      setEvents(evList);
      // Load wishlist summary for the most relevant event (e.g. Friends or Cousins)
      const wlTarget =
        evList.find((e) => e.id === 'evt-friends') ||
        evList.find((e) => e.id === 'evt-cousins') ||
        evList[0];
      if (wlTarget) {
        const wl = await wishlistService.getMyWishlist(wlTarget.id);
        setPrimaryWishlist(wl);
      } else {
        setPrimaryWishlist(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your Secret Santa events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, user?.id]);

  if (!user) {
    return (
      <DirectionShell activeNav="dashboard">
        <ErrorState
          title="Sign in required"
          message="Please sign in to view your Secret Santa dashboard."
          action={
            <Link to="/login" className="underline text-sm font-semibold">
              Go to sign in
            </Link>
          }
        />
      </DirectionShell>
    );
  }

  const invitePreviewEvent = events.find((e) => !isEventRegistrationClosed(e)) || null;

  return (
    <DirectionShell activeNav="dashboard">
      {loading ? (
        <LoadingState message="Opening your seasonal ledger…" />
      ) : error ? (
        <ErrorState
          title="Could not load dashboard"
          message={error}
          onRetry={() => void loadData()}
        />
      ) : direction === 'atelier' ? (
        <AtelierDashboard
          user={user}
          events={events}
          primaryWishlist={primaryWishlist}
          invitePreviewEvent={invitePreviewEvent}
        />
      ) : direction === 'workshop' ? (
        <WorkshopDashboard
          user={user}
          events={events}
          primaryWishlist={primaryWishlist}
        />
      ) : (
        <StorybookDashboard
          user={user}
          events={events}
          invitePreviewEvent={invitePreviewEvent}
        />
      )}
    </DirectionShell>
  );
}
