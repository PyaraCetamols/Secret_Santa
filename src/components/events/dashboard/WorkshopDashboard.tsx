import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Gift, Link2, ListChecks, Plus } from 'lucide-react';
import { useEventCarousel } from '../../../hooks/useCountdown';
import { EventCountdownDisplay } from '../../common/EventCountdownCard';
import type { Event, User, Wishlist } from '../../../types';
import {
  formatBudgetRange,
  formatEventStatusLabel,
  formatEventSummaryStats,
  formatShortDate,
  partitionEvents,
} from '../../../utils/format';

interface DashboardViewProps {
  user: User;
  events: Event[];
  primaryWishlist: Wishlist | null;
}

const PARCEL_THEMES = ['p-cran', 'p-green', 'p-cream'] as const;

export function WorkshopDashboard({ user, events, primaryWishlist }: DashboardViewProps) {
  const navigate = useNavigate();
  const [openEventId, setOpenEventId] = useState<string | null>(null);
  const firstName = user.name.split(' ')[0];

  const { upcoming, closed, counts } = partitionEvents(events);
  const {
    orderedEvents,
    selectedEvent,
    selectedIndex,
    total,
    drawCompleted,
    countdown,
    selectPrev,
    selectNext,
    selectByIndex,
  } = useEventCarousel(upcoming);
  const wishlistEvent = events.find((e) => e.id === primaryWishlist?.eventId) || events[0];
  const statsLabel = events.length === 0 ? '0 events' : formatEventSummaryStats(counts);

  const toggleParcel = (id: string) => {
    setOpenEventId((prev) => (prev === id ? null : id));
  };

  return (
    <main className="ws-main !pt-12 md:!pt-14">
      <section className="hero">
        <div>
          <h1 className="ws-h1">Evening, {firstName}</h1>
          <p className="hero-sub">
            {events.length === 0
              ? 'No events on the bench yet · wrap your first Secret Santa'
              : `${statsLabel}${
                  selectedEvent
                    ? drawCompleted
                      ? ` · ${selectedEvent.name} draw completed`
                      : ` · next deadline ${formatShortDate(selectedEvent.registrationDeadline)}`
                    : ' · no upcoming events'
                }`}
          </p>
          <div className="actions">
            <button
              type="button"
              className="btn btn-cran"
              onClick={() => navigate('/create-event')}
            >
              <Plus className="w-4 h-4" />
              Wrap a new event
            </button>
            <button
              type="button"
              className="btn btn-cream"
              onClick={() => navigate('/join')}
            >
              <Link2 className="w-4 h-4" />
              Join with a code
            </button>
          </div>
        </div>

        <EventCountdownDisplay
          events={orderedEvents}
          selectedEvent={selectedEvent}
          selectedIndex={selectedIndex}
          total={total}
          drawCompleted={drawCompleted}
          countdown={countdown}
          onPrev={selectPrev}
          onNext={selectNext}
          onSelectIndex={selectByIndex}
          hasAnyEvents={events.length > 0}
        />
      </section>

      <div className="shelfhead flex-wrap gap-2">
        <h2>On the bench</h2>
        <span>{statsLabel}</span>
      </div>

      {events.length === 0 ? (
        <div className="ws-panel p-8 text-center mt-4">
          <h3 className="font-['Fredoka'] text-2xl font-medium mb-2">
            Your workshop bench is clear
          </h3>
          <p className="text-sm text-[#4E5B50] max-w-md mx-auto mb-5 font-semibold">
            Wrap a new Secret Santa event to invite your group, or enter a 6-character invitation code to join one.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="btn btn-cran"
              onClick={() => navigate('/create-event')}
            >
              <Plus className="w-4 h-4" />
              Wrap a new event
            </button>
            <button
              type="button"
              className="btn btn-cream"
              onClick={() => navigate('/join')}
            >
              <Link2 className="w-4 h-4" />
              Join with a code
            </button>
          </div>
        </div>
      ) : (
        <>
          {upcoming.length === 0 ? (
            <div className="ws-panel p-6 text-center mt-4">
              <p className="text-sm text-[#4E5B50] font-bold m-0">
                No upcoming events on your bench right now. Your past events are listed below.
              </p>
            </div>
          ) : (
            <>
              <div className="shelf" role="list" aria-label="Events shelf">
                {upcoming.map((ev, index) => {
                  const theme = PARCEL_THEMES[index % PARCEL_THEMES.length];
                  const isOpen = openEventId === ev.id;
                  const isDim = openEventId !== null && !isOpen;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      aria-expanded={isOpen}
                      className={`parcel ${theme} ${isOpen ? 'is-open' : ''} ${isDim ? 'is-dim' : ''}`}
                      onClick={() => toggleParcel(ev.id)}
                    >
                      <span className="string" />
                      <span className="tag">{ev.name}</span>
                      <span className="box">
                        <span className="ribbon-v" />
                        <span className="ribbon-h" />
                        <span className="lid" />
                        <span className="bow" />
                      </span>
                      <span className="shade" />
                    </button>
                  );
                })}
              </div>

              {upcoming.map((ev) => {
                const isOpen = openEventId === ev.id;
                const isDrawReady = ev.status === 'DRAW_COMPLETED';
                const isCompleted = ev.status === 'EXCHANGE_COMPLETED';
                return (
                  <section
                    key={ev.id}
                    className={`detail ${isOpen ? 'on' : ''}`}
                    aria-hidden={!isOpen}
                  >
                    <div className="detail-in">
                      <div>
                        <h3>{ev.name}</h3>
                        <div className="chips">
                          <span className="chip">{ev.participantCount} guests</span>
                          <span className="chip">
                            {formatBudgetRange(ev.budget, ev.currency, ev.budgetMin)}
                          </span>
                          <span className="chip">{formatShortDate(ev.exchangeDate)}</span>
                          <span className={`chip ${isCompleted ? 'cran' : 'gold'}`}>
                            {isDrawReady
                              ? `Draw version ${ev.drawVersion || 1}`
                              : formatEventStatusLabel(ev.status, ev.registrationClosed)}
                          </span>
                        </div>
                      </div>
                      {isDrawReady ? (
                        <button
                          type="button"
                          className="btn btn-cran btn-sm"
                          onClick={() => navigate(`/events/${ev.id}/draw`)}
                        >
                          Open my parcel
                          <Gift className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-cran btn-sm"
                          onClick={() => navigate(`/events/${ev.id}`)}
                        >
                          Open event
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="detail-foot">
                      <p>
                        {isDrawReady
                          ? 'Your private parcel is sealed and ready to untie'
                          : ev.registrationClosed
                          ? 'Registration closed — ready for the organiser draw'
                          : 'Draw not generated yet'}
                      </p>
                      <button
                        type="button"
                        className="btn btn-cream btn-sm"
                        onClick={() => navigate(`/events/${ev.id}`)}
                      >
                        {isDrawReady ? 'Open event' : 'Review participants'}
                      </button>
                    </div>
                  </section>
                );
              })}
            </>
          )}

          {closed.length > 0 && (
            <section className="mt-8" aria-label="Past Events">
              <div className="shelfhead">
                <h2>Past Events</h2>
                <span>{closed.length} Closed</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                {closed.map((ev) => {
                  const statusLabel =
                    ev.status === 'EXCHANGE_COMPLETED'
                      ? 'Exchange completed'
                      : ev.status === 'DRAW_COMPLETED'
                      ? 'Draw completed'
                      : 'Closed';
                  return (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className="ws-panel p-4 flex items-center justify-between gap-4 opacity-90 hover:opacity-100 transition-opacity no-underline text-inherit"
                    >
                      <div className="min-w-0">
                        <h3 className="font-['Fredoka'] text-lg font-medium m-0 mb-1.5 truncate">
                          {ev.name}
                        </h3>
                        <div className="chips">
                          <span className="chip">{ev.participantCount} guests</span>
                          <span className="chip">
                            {formatBudgetRange(ev.budget, ev.currency, ev.budgetMin)}
                          </span>
                          <span className="chip">{formatShortDate(ev.exchangeDate)}</span>
                          <span className="chip cran">{statusLabel}</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 shrink-0 opacity-70" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {wishlistEvent && (
        <div className="wlstrip">
          <span className="ic">
            <ListChecks className="w-5 h-5" />
          </span>
          <div className="txt">
            <b>Wishlist</b>
          </div>
          <div className="stickers">
            {(primaryWishlist?.items.slice(0, 3) ?? []).map((item) => (
              <span key={item.id} className="st">
                {item.name.split(' ').slice(0, 2).join(' ').toLowerCase()}
              </span>
            ))}
          </div>
          <Link className="ghostlink" to={`/events/${wishlistEvent.id}/wishlist`}>
            Open wishlist
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </main>
  );
}
