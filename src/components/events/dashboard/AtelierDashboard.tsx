import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { motion } from 'motion/react';
import { useEventCarousel } from '../../../hooks/useCountdown';
import { EventCountdownDisplay } from '../../common/EventCountdownCard';
import type { Event, User, Wishlist } from '../../../types';
import {
  formatBudgetRange,
  formatEventStatusLabel,
  formatEventSummaryStats,
  formatNumberWord,
  formatShortDate,
  isEventRegistrationClosed,
  partitionEvents,
} from '../../../utils/format';

interface DashboardViewProps {
  user: User;
  events: Event[];
  primaryWishlist: Wishlist | null;
  invitePreviewEvent: Event | null;
}

export function AtelierDashboard({
  user,
  events,
  invitePreviewEvent,
}: DashboardViewProps) {
  const navigate = useNavigate();
  const firstName = user.name.split(' ')[0];

  const { upcoming, drawCompleted, closed, counts } = partitionEvents(events);
  const {
    orderedEvents,
    selectedEvent,
    selectedIndex,
    total,
    drawCompleted: selectedDrawCompleted,
    countdown,
    selectPrev,
    selectNext,
    selectByIndex,
  } = useEventCarousel(upcoming);
  const sealedDrawEvent = drawCompleted[0];
  const wishlistTargetEvent = upcoming[0] || events[0];

  const summaryText =
    events.length === 0 ? 'No commissions yet' : formatEventSummaryStats(counts);

  const nightsLeft = Math.max(0, Number(countdown.days));
  const nightsText = !selectedEvent
    ? events.length === 0
      ? 'Ready for your first seasonal exchange'
      : 'No upcoming events'
    : selectedDrawCompleted
    ? `Draw completed · ${selectedEvent.name}`
    : countdown.state === 'invalid'
    ? selectedEvent.name
    : countdown.state === 'expired'
    ? `Exchange time reached · ${selectedEvent.name}`
    : nightsLeft === 0
    ? `Exchange today · ${selectedEvent.name}`
    : `${formatNumberWord(nightsLeft)} ${nightsLeft === 1 ? 'night' : 'nights'} until ${selectedEvent.name}`;

  const openInviteEvents = upcoming.filter((e) => !isEventRegistrationClosed(e));
  const ticketEvent =
    invitePreviewEvent && !isEventRegistrationClosed(invitePreviewEvent)
      ? invitePreviewEvent
      : openInviteEvents[0] || null;

  return (
    <main className="at-main">
      <section className="head">
        <div>
          <h1 className="at-h1">
            Good evening, <em>{firstName}</em>
          </h1>
          <p className="dateline">
            <span>
              {new Date().toLocaleDateString('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </span>
            <span className="d" aria-hidden="true" />
            <span>{nightsText}</span>
          </p>
        </div>
        <img
          alt="Engraved gift with a cranberry ribbon and holly"
          className="plate"
          src="/assets/atelier-gift.svg"
        />
      </section>

      <div className="cols">
        <section aria-label="Commissions">
          <div className="sec">
            <h2>Commissions</h2>
            <span>{summaryText}</span>
          </div>

          {events.length === 0 ? (
            <div className="at-card mt-6 text-center py-12">
              <p className="k mb-2">Atelier Ledger</p>
              <h3 className="font-['Playfair_Display'] text-2xl font-medium mb-2">
                No Secret Santa commissions yet
              </h3>
              <p className="text-sm text-[#54695B] max-w-md mx-auto mb-6">
                Begin a new Secret Santa event for friends or family, or open an invitation with a six-character code.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link className="at-btn" to="/create-event">
                  New commission
                </Link>
                <Link className="at-btn-outline" to="/join">
                  Open invitation code
                </Link>
              </div>
            </div>
          ) : (
            <>
              {upcoming.length === 0 ? (
                <div className="at-card mt-5 py-6 text-center">
                  <p className="text-sm text-[#54695B] m-0">
                    No upcoming commissions right now. Your past events are listed below.
                  </p>
                </div>
              ) : (
                upcoming.map((ev, index) => {
                  const statusLabel = formatEventStatusLabel(ev.status, ev.registrationClosed);
                  return (
                    <motion.div
                      key={ev.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: index * 0.04 }}
                    >
                      <Link className="row" to={`/events/${ev.id}`}>
                        <span className="idx">{String(index + 1).padStart(2, '0')}</span>
                        <div>
                          <h3>{ev.name}</h3>
                          <p className="rmeta">
                            <span>{formatNumberWord(ev.participantCount)} guests</span>
                            <span className="d" />
                            <span>{formatBudgetRange(ev.budget, ev.currency, ev.budgetMin)}</span>
                            <span className="d" />
                            <span>{formatShortDate(ev.exchangeDate)}</span>
                            {ev.organiserId === user.id && (
                              <>
                                <span className="d" />
                                <span>Organiser</span>
                              </>
                            )}
                          </p>
                        </div>
                        <span className="state">
                          <i aria-hidden="true" />
                          {statusLabel}
                        </span>
                        <span className="go" aria-hidden="true">
                          →
                        </span>
                      </Link>
                    </motion.div>
                  );
                })
              )}

              {sealedDrawEvent && (
                <Link className="row is-letter" to={`/events/${sealedDrawEvent.id}/draw`}>
                  <span className="idx">
                    <span className="seal-sm" aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Your parcel is sealed</h3>
                    <p className="rmeta">
                      <span>{sealedDrawEvent.name}</span>
                      <span className="d" />
                      <span>Draw version {sealedDrawEvent.drawVersion || 1}</span>
                    </p>
                  </div>
                  <span className="state is-cran">
                    <i aria-hidden="true" />
                    Open it
                  </span>
                  <span className="go" aria-hidden="true">
                    →
                  </span>
                </Link>
              )}

              {closed.length > 0 && (
                <div className="mt-10" aria-label="Past Events">
                  <div className="sec">
                    <h2>Past Events</h2>
                    <span>{closed.length} Closed</span>
                  </div>
                  {closed.map((ev, index) => {
                    const statusLabel =
                      ev.status === 'EXCHANGE_COMPLETED'
                        ? 'Exchange completed'
                        : ev.status === 'DRAW_COMPLETED'
                        ? 'Draw completed'
                        : 'Closed';
                    return (
                      <Link key={ev.id} className="row opacity-80" to={`/events/${ev.id}`}>
                        <span className="idx">{String(index + 1).padStart(2, '0')}</span>
                        <div>
                          <h3>{ev.name}</h3>
                          <p className="rmeta">
                            <span>{formatNumberWord(ev.participantCount)} guests</span>
                            <span className="d" />
                            <span>{formatBudgetRange(ev.budget, ev.currency, ev.budgetMin)}</span>
                            <span className="d" />
                            <span>{formatShortDate(ev.exchangeDate)}</span>
                            {ev.organiserId === user.id && (
                              <>
                                <span className="d" />
                                <span>Organiser</span>
                              </>
                            )}
                          </p>
                        </div>
                        <span className="state is-mute">
                          <i aria-hidden="true" />
                          {statusLabel}
                        </span>
                        <span className="go" aria-hidden="true">
                          →
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </>
          )}

          <div className="signed">
            <p>Wrapping paper, scissors and the good pen are in the second drawer.</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link className="at-signed-join" to="/join">
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                Join with code
              </Link>
              <Link to="/create-event">New commission</Link>
            </div>
          </div>
        </section>

        <aside aria-label="Invitation and countdown">
          {ticketEvent && ticketEvent.inviteCode ? (
            <div className="ticket">
              <span className="seal" aria-hidden="true">
                SS
              </span>
              <p className="k">Invitation</p>
              <h2>{ticketEvent.name}</h2>
              <p className="tmeta">
                <span>{formatShortDate(ticketEvent.exchangeDate)}</span>
                {ticketEvent.location && (
                  <>
                    <span className="d" />
                    <span>{ticketEvent.location}</span>
                  </>
                )}
              </p>
              <div className="hair" />
              <div className="coderow">
                <span>Code</span>
                <b>{ticketEvent.inviteCode}</b>
              </div>
              <Link
                className="tlink"
                to={`/join/${ticketEvent.inviteCode}`}
              >
                Open invitation
              </Link>
            </div>
          ) : events.length > 0 ? (
            <div className="ticket">
              <span className="seal" aria-hidden="true">
                SS
              </span>
              <p className="k">Registration Closed</p>
              <h2>Invitations sealed</h2>
              <div className="hair" />
              <p className="text-xs text-[#54695B] m-0">
                Registration for this event is closed. New participants can no longer join.
              </p>
            </div>
          ) : (
            <div className="ticket">
              <span className="seal" aria-hidden="true">
                SS
              </span>
              <p className="k">Invitation</p>
              <h2>Have a gift code?</h2>
              <p className="tmeta">
                <span>Enter your six-letter code</span>
              </p>
              <div className="hair" />
              <button
                type="button"
                className="tlink bg-transparent border-0 cursor-pointer"
                onClick={() => navigate('/join')}
              >
                Open invitation
              </button>
            </div>
          )}

          <EventCountdownDisplay
            events={orderedEvents}
            selectedEvent={selectedEvent}
            selectedIndex={selectedIndex}
            total={total}
            drawCompleted={selectedDrawCompleted}
            countdown={countdown}
            onPrev={selectPrev}
            onNext={selectNext}
            onSelectIndex={selectByIndex}
            hasAnyEvents={events.length > 0}
          />

          {wishlistTargetEvent && (
            <Link className="wishlink" to={`/events/${wishlistTargetEvent.id}/wishlist`}>
              Wishlist
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
