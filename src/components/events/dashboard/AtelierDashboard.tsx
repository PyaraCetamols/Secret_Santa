import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { motion } from 'motion/react';
import { useNearestEventCountdown } from '../../../hooks/useCountdown';
import type { Event, User, Wishlist } from '../../../types';
import {
  formatBudgetRange,
  formatEventStatusLabel,
  formatNumberWord,
  formatShortDate,
  isEventRegistrationClosed,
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
  primaryWishlist,
  invitePreviewEvent,
}: DashboardViewProps) {
  const navigate = useNavigate();
  const firstName = user.name.split(' ')[0];

  const activeEvents = events.filter(
    (e) => e.status === 'REGISTRATION_OPEN' || e.status === 'DRAW_COMPLETED' || e.status === 'DRAFT'
  );
  const closedEvents = events.filter((e) => e.status === 'EXCHANGE_COMPLETED');
  const { nextUpcoming, countdown } = useNearestEventCountdown(events);
  const sealedDrawEvent = events.find((e) => e.status === 'DRAW_COMPLETED');
  const wishlistTargetEvent = events[0];
  const wishlistCount = primaryWishlist?.items.length ?? 0;

  const summaryText =
    events.length === 0
      ? 'No commissions yet'
      : `${formatNumberWord(activeEvents.length)} running, ${formatNumberWord(closedEvents.length).toLowerCase()} closed`;

  const nightsLeft = Math.max(0, Math.floor(Number(countdown.hours) / 24));
  const nightsText =
    nextUpcoming
      ? nightsLeft === 0
        ? `Exchange today · ${nextUpcoming.name}`
        : `${formatNumberWord(nightsLeft)} ${nightsLeft === 1 ? 'night' : 'nights'} until the exchange`
      : 'Ready for your first seasonal exchange';

  const openInviteEvents = events.filter((e) => !isEventRegistrationClosed(e));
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
              {events.map((ev, index) => {
                const isMute = ev.status === 'EXCHANGE_COMPLETED';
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
                      <span className={`state ${isMute ? 'is-mute' : ''}`}>
                        <i aria-hidden="true" />
                        {statusLabel}
                      </span>
                      <span className="go" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </motion.div>
                );
              })}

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

          <div className="stub">
            {nextUpcoming ? (
              <>
                <div className="stub-top">
                  <span>Gifts out the door</span>
                  <b>{formatShortDate(nextUpcoming.exchangeDate)}</b>
                </div>
                <div className="clock" aria-label="Countdown to exchange">
                  <div className="u">
                    <div className="n">{countdown.hours}</div>
                    <div className="l">Hours</div>
                  </div>
                  <div className="c">:</div>
                  <div className="u">
                    <div className="n">{countdown.mins}</div>
                    <div className="l">Mins</div>
                  </div>
                  <div className="c">:</div>
                  <div className="u">
                    <div className="n">{countdown.secs}</div>
                    <div className="l">Secs</div>
                  </div>
                </div>
              </>
            ) : (
              <div className="clock" aria-label="No upcoming events">
                <span className="n" style={{ fontSize: '18px' }}>No Upcoming Events</span>
              </div>
            )}
          </div>

          {wishlistTargetEvent && (
            <Link className="wishlink" to={`/events/${wishlistTargetEvent.id}/wishlist`}>
              My wishlist
              <span>{formatNumberWord(wishlistCount)} written</span>
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
