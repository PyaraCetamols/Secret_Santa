import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Moon } from 'lucide-react';
import { motion } from 'motion/react';
import { useEventCarousel } from '../../../hooks/useCountdown';
import { EventCountdownDisplay } from '../../common/EventCountdownCard';
import type { Event, User } from '../../../types';
import {
  formatBudgetRange,
  formatDayMonth,
  formatEventStatusLabel,
  formatNumberWord,
  formatShortDate,
  isEventRegistrationClosed,
} from '../../../utils/format';

interface DashboardViewProps {
  user: User;
  events: Event[];
  invitePreviewEvent: Event | null;
}

export function StorybookDashboard({
  user,
  events,
  invitePreviewEvent,
}: DashboardViewProps) {
  const navigate = useNavigate();
  const firstName = user.name.split(' ')[0];

  const activeEvents = events.filter(
    (e) => e.status === 'REGISTRATION_OPEN' || e.status === 'DRAW_COMPLETED' || e.status === 'DRAFT'
  );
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
  } = useEventCarousel(events);
  const nightsNum = Math.max(0, Number(countdown.days));
  const primaryActionEvent = activeEvents[0] || events[0];
  const openInviteEvents = events.filter((e) => !isEventRegistrationClosed(e));
  const ticketEvent =
    invitePreviewEvent && !isEventRegistrationClosed(invitePreviewEvent)
      ? invitePreviewEvent
      : openInviteEvents[0] || null;

  return (
    <main className="sb-main">
      <section className="hero">
        <div>
          <h1 className="sb-h1">
            Good evening, <em>{firstName}</em>
          </h1>
          <p className="starline">
            <Moon className="w-3.5 h-3.5 text-[#E3C07F]" />
            {!selectedEvent
              ? 'Begin your winter gift exchange'
              : drawCompleted
              ? `Draw completed · ${selectedEvent.name}`
              : countdown.state === 'invalid'
              ? selectedEvent.name
              : countdown.state === 'expired'
              ? `Exchange time reached · ${selectedEvent.name}`
              : nightsNum === 0
              ? `Tonight's chapter · ${selectedEvent.name}`
              : `${formatNumberWord(nightsNum)} ${nightsNum === 1 ? 'night' : 'nights'} until ${selectedEvent.name}`}
          </p>
          <div className="actions">
            {primaryActionEvent ? (
              <Link className="btn btn-cream" to={`/events/${primaryActionEvent.id}`}>
                Open {primaryActionEvent.name}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link className="btn btn-cream" to="/create-event">
                Create an event
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link className="btn btn-ghost" to="/join">
              Join with a code
            </Link>
          </div>
        </div>

        <div className="window">
          <img
            alt="Snow-covered village at night with lit windows"
            src="/assets/storybook-village.svg"
          />
          <span className="sill" aria-hidden="true" />
        </div>
      </section>

      <div className="grid">
        <section aria-label="Your events">
          <div className="sect">
            <h2>Your events</h2>
            <span>
              {formatNumberWord(events.length)} this season
            </span>
          </div>

          {events.length === 0 ? (
            <div className="sb-surface mt-6 text-center py-12">
              <h3 className="font-['Fraunces'] text-2xl font-normal mb-2">
                No chapters opened yet
              </h3>
              <p className="text-sm text-[#F4E7CF]/70 max-w-md mx-auto mb-6">
                Create a Secret Santa evening for your friends or family, or enter an invitation code.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link className="btn btn-cream" to="/create-event">
                  Create event
                </Link>
                <Link className="btn btn-ghost" to="/join">
                  Join with a code
                </Link>
              </div>
            </div>
          ) : (
            events.map((ev, idx) => {
              const { dayMonth, weekday } = formatDayMonth(ev.exchangeDate);
              const isSealed = ev.status === 'DRAW_COMPLETED';
              const isDone = ev.status === 'EXCHANGE_COMPLETED';
              return (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.04 }}
                >
                  <Link className="ch" to={`/events/${ev.id}`}>
                    <div className="date">
                      {dayMonth}
                      <span>{weekday}</span>
                    </div>
                    <div>
                      <h3>{ev.name}</h3>
                      <p>
                        <span>{formatNumberWord(ev.participantCount)} guests</span>
                        <span className="d" />
                        <span>{formatBudgetRange(ev.budget, ev.currency, ev.budgetMin)}</span>
                        {ev.location && (
                          <>
                            <span className="d" />
                            <span>{ev.location}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <span
                      className={`status ${isSealed ? 'cran' : isDone ? 'dim' : ''}`}
                    >
                      <span className="pip" aria-hidden="true" />
                      {isSealed
                        ? 'Parcel sealed'
                        : formatEventStatusLabel(ev.status, ev.registrationClosed)}
                    </span>
                  </Link>
                </motion.div>
              );
            })
          )}
        </section>

        <aside aria-label="Invitation letter">
          {ticketEvent && ticketEvent.inviteCode ? (
            <div className="letter-card">
              <span className="seal" aria-hidden="true">
                SS
              </span>
              <p className="k">An invitation</p>
              <h3>{ticketEvent.name}</h3>
              <p className="lmeta">
                {formatShortDate(ticketEvent.exchangeDate)}
                {ticketEvent.location ? ` · ${ticketEvent.location}` : ''}
              </p>
              <div className="rule" />
              <div className="coderow">
                <span>Code</span>
                <b>{ticketEvent.inviteCode}</b>
              </div>
              <button
                type="button"
                className="btn-dark"
                onClick={() => navigate(`/join/${ticketEvent.inviteCode}`)}
              >
                Open invitation
              </button>
              <p className="hand">
                {formatNumberWord(ticketEvent.participantCount).toLowerCase()} of us so far
              </p>
            </div>
          ) : events.length > 0 ? (
            <div className="letter-card">
              <span className="seal" aria-hidden="true">
                SS
              </span>
              <p className="k">Registration Closed</p>
              <h3>Invitations sealed</h3>
              <div className="rule" />
              <p className="text-xs text-[#6E6A5C] text-center m-0">
                Registration for this event is closed. New participants can no longer join.
              </p>
            </div>
          ) : (
            <div className="letter-card">
              <span className="seal" aria-hidden="true">
                SS
              </span>
              <p className="k">An invitation</p>
              <h3>Have a code?</h3>
              <p className="lmeta">Enter your six-letter invitation</p>
              <div className="rule" />
              <button
                type="button"
                className="btn-dark"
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
            drawCompleted={drawCompleted}
            countdown={countdown}
            onPrev={selectPrev}
            onNext={selectNext}
            onSelectIndex={selectByIndex}
          />

          <p className="railnote">
            Wrapping paper and the good scissors are in the second drawer.
          </p>
        </aside>
      </div>
    </main>
  );
}
