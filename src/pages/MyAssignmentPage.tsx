import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Gift, Lock, Sparkles } from 'lucide-react';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { Avatar } from '../components/common/Avatar';
import { EventCountdownInline } from '../components/common/EventCountdownCard';
import { ErrorState, LoadingState } from '../components/common/StateViews';
import { drawService, eventService, wishlistService } from '../services';
import type { Event, MyAssignment, Wishlist } from '../types';
import {
  formatBudgetRange,
  formatMoney,
  formatShortDate,
  priorityToStars,
} from '../utils/format';

export function MyAssignmentPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { direction } = useDirection();

  const [event, setEvent] = useState<Event | null>(null);
  const [assignment, setAssignment] = useState<MyAssignment | null>(null);
  const [recipientWishlist, setRecipientWishlist] = useState<Wishlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAssignment = useCallback(async () => {
    if (!eventId) {
      setError('No event selected.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const ev = await eventService.getEvent(eventId);
      setEvent(ev);
      if (ev.status === 'DRAW_COMPLETED' || ev.status === 'EXCHANGE_COMPLETED') {
        const [myAssign, recWl] = await Promise.all([
          drawService.getMyAssignment(eventId),
          wishlistService.getAssignedRecipientWishlist(eventId).catch(() => null),
        ]);
        setAssignment(myAssign);
        setRecipientWishlist(recWl);
      } else {
        setAssignment(null);
        setRecipientWishlist(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your assignment.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadAssignment();
  }, [loadAssignment]);

  const mainCls =
    direction === 'atelier'
      ? 'at-main max-w-4xl'
      : direction === 'workshop'
      ? 'ws-main max-w-4xl'
      : 'sb-main max-w-4xl';

  const cardCls =
    direction === 'atelier'
      ? 'at-card-framed'
      : direction === 'workshop'
      ? 'ws-panel p-8'
      : 'letter-card !p-9';

  const headingCls =
    direction === 'atelier'
      ? "font-['Playfair_Display'] font-medium"
      : direction === 'workshop'
      ? "font-['Fredoka'] font-medium"
      : "font-['Fraunces'] font-light";

  return (
    <DirectionShell activeNav="events">
      <main className={mainCls}>
        <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
          <Link
            to={event ? `/events/${event.id}` : '/dashboard'}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] opacity-75 hover:opacity-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {event?.name || 'dashboard'}
          </Link>
          {assignment && (
            <Link
              to={`/events/${assignment.eventId}/draw`}
              className="text-xs underline opacity-80 hover:opacity-100"
            >
              Open animated parcel reveal
            </Link>
          )}
        </div>

        {loading ? (
          <LoadingState message="Retrieving your private assignment…" />
        ) : error || !event ? (
          <ErrorState
            title="Assignment unavailable"
            message={error || 'Event could not be loaded.'}
            onRetry={() => void loadAssignment()}
          />
        ) : event.status !== 'DRAW_COMPLETED' && event.status !== 'EXCHANGE_COMPLETED' ? (
          <div className={`${cardCls} text-center py-10 space-y-4`}>
            <Lock className="w-8 h-8 mx-auto opacity-70" />
            <h1 className={`${headingCls} text-3xl m-0`}>Waiting for the draw</h1>
            <div className="flex justify-center">
              <EventCountdownInline key={event.id} event={event} />
            </div>
            <p className="text-sm opacity-80 max-w-md mx-auto">
              Assignments have not been generated for {event.name} yet. Once the organiser runs the
              draw, your private recipient and their wishlist will appear here.
            </p>
            <Link
              to={`/events/${event.id}/wishlist`}
              className={
                direction === 'atelier'
                  ? 'at-btn'
                  : direction === 'workshop'
                  ? 'btn btn-cran'
                  : 'btn-dark !w-auto px-6 inline-flex items-center'
              }
            >
              Update my wishlist in the meantime
            </Link>
          </div>
        ) : !assignment ? (
          <div className={`${cardCls} text-center py-10 space-y-3`}>
            <Lock className="w-8 h-8 mx-auto opacity-70" />
            <h1 className={`${headingCls} text-3xl m-0`}>No assignment found</h1>
            <p className="text-sm opacity-80 max-w-md mx-auto">
              Your account does not currently have an active assignment in {event.name}.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            <section className={cardCls}>
              {direction === 'atelier' && <span className="seal" aria-hidden="true">SS</span>}
              {direction === 'storybook' && <span className="seal" aria-hidden="true">SS</span>}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-current/15">
                <div className="flex items-center gap-4">
                  <Avatar
                    userId={assignment.recipient.id}
                    name={assignment.recipient.name}
                    src={assignment.recipient.avatarUrl}
                    className="w-16 h-16 rounded-full object-cover border-2 border-current/25 shrink-0"
                  />
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.24em] opacity-70 m-0 mb-1">
                      You are gifting · Draw version {assignment.drawVersion}
                    </p>
                    <h1 className={`${headingCls} text-4xl m-0`}>{assignment.recipient.name}</h1>
                    <p className="text-xs opacity-75 m-0 mt-1">
                      {assignment.recipient.city}
                      {assignment.recipient.city && assignment.recipient.email ? ' · ' : ''}
                      {assignment.recipient.email}
                    </p>
                  </div>
                </div>

                {assignment.assignmentUpdated && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 bg-[#D72C3F] text-[#FFFDF7] rounded-full self-start">
                    <Sparkles className="w-3.5 h-3.5" />
                    Assignment updated
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-b border-current/15 text-sm">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] opacity-65 block">
                    Event
                  </span>
                  <b>{assignment.eventName}</b>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] opacity-65 block">
                    Gift budget
                  </span>
                  <b>
                    {formatBudgetRange(
                      assignment.budget,
                      assignment.currency,
                      assignment.budgetMin
                    )}
                  </b>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] opacity-65 block">
                    Exchange date
                  </span>
                  <b>{formatShortDate(assignment.exchangeDate)}</b>
                </div>
              </div>

              <div className="pt-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className={`${headingCls} text-2xl m-0`}>
                    {assignment.recipient.name.split(' ')[0]}&apos;s wishlist
                  </h2>
                  <span className="text-xs opacity-70">
                    {assignment.recipient.name.split(' ')[0]} will not know who viewed this
                  </span>
                </div>

                {!recipientWishlist || recipientWishlist.items.length === 0 ? (
                  <div className="p-6 border border-dashed border-current/25 text-center text-sm opacity-75">
                    {assignment.recipient.name} hasn&apos;t added any wishlist items yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-current/15 m-0 p-0 list-none">
                    {recipientWishlist.items.map((item) => {
                      const stars = priorityToStars(item.priority);
                      return (
                        <li
                          key={item.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Gift className="w-4 h-4 opacity-70 shrink-0" />
                              <span className="font-semibold text-base">{item.name}</span>
                              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 border border-current/20">
                                {stars === 3 ? 'Top pick' : stars === 2 ? 'Would love' : 'Idea'}
                              </span>
                            </div>
                            {item.description && (
                              <p className="text-xs opacity-80 m-0 pl-6">{item.description}</p>
                            )}
                            {item.productUrl && (
                              <a
                                href={item.productUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs underline pl-6"
                              >
                                Product link
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <div className="font-semibold text-base whitespace-nowrap pl-6 sm:pl-0">
                            {item.estimatedPrice !== undefined
                              ? formatMoney(item.estimatedPrice, assignment.currency)
                              : '—'}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </DirectionShell>
  );
}
