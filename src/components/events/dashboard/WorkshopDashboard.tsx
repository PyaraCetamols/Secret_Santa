import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Gift, Link2, ListChecks, Plus } from 'lucide-react';
import { useNearestEventCountdown } from '../../../hooks/useCountdown';
import type { Event, User, Wishlist } from '../../../types';
import {
  formatBudgetRange,
  formatEventStatusLabel,
  formatNumberWord,
  formatShortDate,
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

  const activeEvents = events.filter(
    (e) => e.status === 'REGISTRATION_OPEN' || e.status === 'DRAW_COMPLETED' || e.status === 'DRAFT'
  );
  const { nextUpcoming, countdown } = useNearestEventCountdown(events);
  const wishlistEvent = events.find((e) => e.id === primaryWishlist?.eventId) || events[0];
  const nightsNum = Math.max(0, Math.floor(Number(countdown.hours) / 24));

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
              : `${activeEvents.length} ${activeEvents.length === 1 ? 'event' : 'events'} running · next deadline ${
                  nextUpcoming ? formatShortDate(nextUpcoming.registrationDeadline) : 'soon'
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

        <div className="board-countdown">
          {nextUpcoming ? (
            <>
              <div className="lab">
                <span>Gifts out the door</span>
                <span>{formatShortDate(nextUpcoming.exchangeDate)}</span>
              </div>
              <div className="date">
                {nightsNum === 0
                  ? 'Ready for exchange'
                  : `${formatNumberWord(nightsNum)} ${nightsNum === 1 ? 'night' : 'nights'} to go`}
              </div>
              <div className="digits">
                <div className="dg">
                  <b>{countdown.hours}</b>
                  <span>Hours</span>
                </div>
                <div className="dg">
                  <b>{countdown.mins}</b>
                  <span>Mins</span>
                </div>
                <div className="dg">
                  <b>{countdown.secs}</b>
                  <span>Secs</span>
                </div>
              </div>
            </>
          ) : (
            <div className="date" style={{ padding: '16px 0', textAlign: 'center' }}>
              No Upcoming Events
            </div>
          )}
        </div>
      </section>

      <div className="shelfhead">
        <h2>On the bench</h2>
        <span>
          {events.length} {events.length === 1 ? 'event' : 'events'}
        </span>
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
          <div className="shelf" role="list" aria-label="Events shelf">
            {events.map((ev, index) => {
              const theme = PARCEL_THEMES[index % PARCEL_THEMES.length];
              const isOpen = openEventId === ev.id;
              const isDim = openEventId !== null && !isOpen ? true : openEventId === null && ev.status === 'EXCHANGE_COMPLETED';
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

          {events.map((ev) => {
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
                  ) : isCompleted ? (
                    <button
                      type="button"
                      className="btn btn-cream btn-sm"
                      onClick={() => navigate(`/events/${ev.id}`)}
                    >
                      View summary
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
                {!isCompleted && (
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
                )}
              </section>
            );
          })}
        </>
      )}

      {wishlistEvent && (
        <div className="wlstrip">
          <span className="ic">
            <ListChecks className="w-5 h-5" />
          </span>
          <div className="txt">
            <b>Your wishlist</b>
            <span>
              {primaryWishlist?.items.length ?? 0} items · {wishlistEvent.name}
            </span>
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
