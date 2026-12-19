import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { ErrorState, LoadingState } from '../components/common/StateViews';
import { AtelierReveal } from '../components/reveal/AtelierReveal';
import { WorkshopReveal } from '../components/reveal/WorkshopReveal';
import { StorybookReveal } from '../components/reveal/StorybookReveal';
import { EventCountdownInline } from '../components/common/EventCountdownCard';
import { drawService, eventService, wishlistService } from '../services';
import type { DrawStatus, Event, MyAssignment, WishlistItem } from '../types';

export function DrawPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const { direction } = useDirection();

  const [event, setEvent] = useState<Event | null>(null);
  const [drawStatus, setDrawStatus] = useState<DrawStatus | null>(null);
  const [assignment, setAssignment] = useState<MyAssignment | null>(null);
  const [recipientItems, setRecipientItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningDraw, setRunningDraw] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);

  const loadDrawState = useCallback(async () => {
    if (!eventId) {
      setError('Missing event identifier.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [ev, status] = await Promise.all([
        eventService.getEvent(eventId),
        drawService.getDrawStatus(eventId),
      ]);
      setEvent(ev);
      setDrawStatus(status);

      if (ev.status === 'DRAW_COMPLETED' || ev.status === 'EXCHANGE_COMPLETED') {
        const [myAssign, recWl] = await Promise.all([
          drawService.getMyAssignment(eventId),
          wishlistService.getAssignedRecipientWishlist(eventId).catch(() => null),
        ]);
        setAssignment(myAssign);
        setRecipientItems(recWl?.items ?? []);
      } else {
        setAssignment(null);
        setRecipientItems([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load draw details.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadDrawState();
  }, [loadDrawState]);

  const handleCloseRegistration = async () => {
    if (!eventId) return;
    setDrawError(null);
    const updated = await eventService.updateEvent(eventId, { registrationClosed: true });
    setEvent(updated);
    const status = await drawService.getDrawStatus(eventId);
    setDrawStatus(status);
  };

  const handleStartDraw = async () => {
    if (!eventId) return;
    setConfirmOpen(false);
    setRunningDraw(true);
    setDrawError(null);
    try {
      const res = await drawService.startDraw(eventId);
      if (!res.success) {
        setDrawError(res.message);
        return;
      }
      await loadDrawState();
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : 'Draw failed unexpectedly.');
    } finally {
      setRunningDraw(false);
    }
  };

  const isOrganiser = Boolean(user && event && event.organiserId === user.id);

  const backLabel =
    direction === 'atelier'
      ? 'Back to the atelier'
      : direction === 'workshop'
      ? event?.name || 'Back to event'
      : 'Back to the evening';

  return (
    <DirectionShell
      compact
      backTo={event ? `/events/${event.id}` : '/dashboard'}
      backLabel={backLabel}
      revealBg={direction === 'storybook'}
    >
      {loading ? (
        <LoadingState message="Checking parcel seal…" />
      ) : error || !event || !user || !drawStatus ? (
        <ErrorState
          title="Unable to open draw"
          message={error || 'Event not found.'}
          onRetry={() => void loadDrawState()}
          action={
            <Link to="/dashboard" className="underline text-sm font-semibold">
              Return to dashboard
            </Link>
          }
        />
      ) : (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') &&
        assignment ? (
        direction === 'atelier' ? (
          <AtelierReveal user={user} assignment={assignment} recipientItems={recipientItems} />
        ) : direction === 'workshop' ? (
          <WorkshopReveal user={user} assignment={assignment} recipientItems={recipientItems} />
        ) : (
          <StorybookReveal user={user} assignment={assignment} recipientItems={recipientItems} />
        )
      ) : (
        <div className="max-w-2xl mx-auto px-5 py-12 relative z-10">
          <div
            className={
              direction === 'atelier'
                ? 'at-card-framed text-center'
                : direction === 'workshop'
                ? 'ws-panel p-8 text-center'
                : 'letter-card p-8 text-center'
            }
          >
            <p className="text-[10px] uppercase tracking-[0.25em] opacity-70 mb-2">
              {event.name} · Draw &amp; Reveal
            </p>
            <div className="flex justify-center mb-4">
              <EventCountdownInline key={event.id} event={event} />
            </div>

            {runningDraw ? (
              <div className="py-10 space-y-4">
                <Sparkles className="w-8 h-8 mx-auto animate-pulse" />
                <h1 className="text-3xl font-semibold m-0">Matching &amp; sealing parcels…</h1>
                <p className="text-sm opacity-80 max-w-md mx-auto">
                  The service is verifying every participant&apos;s restrictions and generating one
                  private assignment per guest.
                </p>
              </div>
            ) : !isOrganiser ? (
              <div className="py-6 space-y-4">
                <Lock className="w-8 h-8 mx-auto opacity-75" />
                <h1 className="text-3xl font-semibold m-0">Waiting for the draw</h1>
                <p className="text-sm opacity-80 max-w-md mx-auto">
                  {event.organiserName || 'The organiser'} has not started the draw yet. You can
                  still update your wishlist or add restrictions before registration closes.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link
                    to={`/events/${event.id}/wishlist`}
                    className={
                      direction === 'atelier'
                        ? 'at-btn'
                        : direction === 'workshop'
                        ? 'btn btn-cran'
                        : 'btn btn-dark !w-auto px-6'
                    }
                  >
                    Update my wishlist
                  </Link>
                  <Link
                    to={`/events/${event.id}`}
                    className={
                      direction === 'atelier'
                        ? 'at-btn-outline'
                        : direction === 'workshop'
                        ? 'btn btn-cream'
                        : 'px-5 h-[46px] inline-flex items-center border border-[#22201A]/30 text-xs uppercase tracking-[0.18em]'
                    }
                  >
                    Back to event
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-5 text-left">
                <div className="text-center">
                  <h1 className="text-3xl font-semibold m-0 mb-2">Ready to run the draw?</h1>
                  <p className="text-sm opacity-80 m-0">
                    Each of the {drawStatus.readiness.participantCount} guests will privately
                    receive one person, respecting all directed restrictions. Nobody — including you
                    — sees the full list.
                  </p>
                </div>

                <div className="p-4 border border-current/15 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span>Active participants</span>
                    <b>
                      {drawStatus.readiness.participantCount} (min{' '}
                      {drawStatus.readiness.minimumParticipants})
                    </b>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Registration status</span>
                    <b>
                      {drawStatus.readiness.registrationClosed ? 'Closed for draw' : 'Still open'}
                    </b>
                  </div>
                </div>

                {drawStatus.readiness.issues.length > 0 && (
                  <div className="p-4 border border-current/25 bg-current/5 space-y-2 text-xs">
                    <div className="font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      Before you can start
                    </div>
                    <ul className="list-disc pl-5 space-y-1 m-0">
                      {drawStatus.readiness.issues.map((iss) => (
                        <li key={iss}>{iss}</li>
                      ))}
                    </ul>
                    {!drawStatus.readiness.registrationClosed && (
                      <button
                        type="button"
                        onClick={() => void handleCloseRegistration()}
                        className={
                          direction === 'atelier'
                            ? 'at-btn-outline !h-9 !px-4 mt-2'
                            : direction === 'workshop'
                            ? 'btn btn-cream !h-9 !px-4 !text-xs mt-2'
                            : 'px-4 h-9 bg-[#153A2B] text-[#F4E7CF] text-xs uppercase tracking-wider mt-2 cursor-pointer'
                        }
                      >
                        Close registration now
                      </button>
                    )}
                  </div>
                )}

                {drawError && (
                  <div
                    role="alert"
                    className="p-4 border border-[#9E2B33] text-[#9E2B33] bg-[#9E2B33]/10 text-sm font-medium"
                  >
                    {drawError}
                  </div>
                )}

                {confirmOpen ? (
                  <div className="p-4 border border-current/25 space-y-3 text-center">
                    <p className="text-sm font-semibold m-0">
                      Confirm starting the draw for {drawStatus.readiness.participantCount} guests?
                    </p>
                    <div className="flex justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setConfirmOpen(false)}
                        className={
                          direction === 'atelier'
                            ? 'at-btn-outline'
                            : direction === 'workshop'
                            ? 'btn btn-cream'
                            : 'px-5 h-11 border border-[#22201A]/30 text-xs uppercase tracking-wider cursor-pointer'
                        }
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleStartDraw()}
                        className={
                          direction === 'atelier'
                            ? 'at-btn'
                            : direction === 'workshop'
                            ? 'btn btn-cran'
                            : 'btn-dark !w-auto px-6'
                        }
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Confirm &amp; seal parcels
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      disabled={!drawStatus.readiness.canStartDraw}
                      onClick={() => setConfirmOpen(true)}
                      className={
                        direction === 'atelier'
                          ? 'at-btn'
                          : direction === 'workshop'
                          ? 'btn btn-cran'
                          : 'btn-dark !w-auto px-8'
                      }
                    >
                      Start the Secret Santa draw
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </DirectionShell>
  );
}
