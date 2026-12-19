import { Link } from 'react-router-dom';
import { CalendarOff, CheckCircle2, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useDirection } from '../../app/providers/DirectionProvider';
import {
  formatCountdownAccessibleLabel,
  isEventDrawCompleted,
  parseEventTimestamp,
  useCountdown,
  type CountdownParts,
} from '../../hooks/useCountdown';
import type { Event } from '../../types';
import { formatShortDate } from '../../utils/format';

export interface EventCountdownCarouselProps {
  events: Event[];
  selectedEvent: Event | undefined;
  selectedIndex: number;
  total: number;
  drawCompleted: boolean;
  countdown: CountdownParts;
  onPrev: () => void;
  onNext: () => void;
  onSelectIndex: (index: number) => void;
  compactTop?: boolean;
  linkToEvent?: boolean;
  hasAnyEvents?: boolean;
}

interface SingleEventCountdownCardProps {
  event: Event;
  compactTop?: boolean;
  linkToEvent?: boolean;
}

function CountdownClockView({
  direction,
  countdown,
}: {
  direction: 'atelier' | 'workshop' | 'storybook';
  countdown: CountdownParts;
}) {
  const ariaLabel = formatCountdownAccessibleLabel(countdown);

  if (direction === 'workshop') {
    return (
      <div
        className={`digits ${countdown.showDays ? 'is-days' : ''}`}
        aria-label={ariaLabel}
        role="timer"
      >
        {countdown.showDays && (
          <>
            <div className="dg">
              <b>{countdown.days}</b>
              <span>days</span>
            </div>
            <div className="dg-sep" aria-hidden="true">:</div>
          </>
        )}
        <div className="dg">
          <b>{countdown.hours}</b>
          <span>{countdown.showDays ? 'hrs' : 'Hours'}</span>
        </div>
        {countdown.showDays && <div className="dg-sep" aria-hidden="true">:</div>}
        <div className="dg">
          <b>{countdown.mins}</b>
          <span>{countdown.showDays ? 'mins' : 'Mins'}</span>
        </div>
        {countdown.showDays && <div className="dg-sep" aria-hidden="true">:</div>}
        <div className="dg">
          <b>{countdown.secs}</b>
          <span>{countdown.showDays ? 'secs' : 'Secs'}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`clock ${countdown.showDays ? 'is-days' : ''}`}
      aria-label={ariaLabel}
      role="timer"
    >
      {countdown.showDays && (
        <>
          <div className="u">
            <div className="n">{countdown.days}</div>
            <div className="l">days</div>
          </div>
          <div className="c" aria-hidden="true">:</div>
        </>
      )}
      <div className="u">
        <div className="n">{countdown.hours}</div>
        <div className="l">{countdown.showDays ? 'hrs' : 'Hours'}</div>
      </div>
      <div className="c" aria-hidden="true">:</div>
      <div className="u">
        <div className="n">{countdown.mins}</div>
        <div className="l">{countdown.showDays ? 'mins' : 'Mins'}</div>
      </div>
      <div className="c" aria-hidden="true">:</div>
      <div className="u">
        <div className="n">{countdown.secs}</div>
        <div className="l">{countdown.showDays ? 'secs' : 'Secs'}</div>
      </div>
    </div>
  );
}

export function EventCountdownDisplay({
  events,
  selectedEvent,
  selectedIndex,
  total,
  drawCompleted,
  countdown,
  onPrev,
  onNext,
  onSelectIndex,
  compactTop = false,
  linkToEvent = true,
  hasAnyEvents = false,
}: EventCountdownCarouselProps) {
  const { direction } = useDirection();
  const hasCarousel = total > 1;
  const isWorkshop = direction === 'workshop';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasCarousel) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onNext();
    }
  };

  const containerCls = isWorkshop
    ? `board-countdown ${compactTop ? 'is-event-sidebar' : ''}`
    : `stub ${compactTop ? '!mt-0' : ''}`;

  const renderDateLabel = (ev: Event) =>
    Number.isNaN(parseEventTimestamp(ev.exchangeDate))
      ? 'Date TBD'
      : formatShortDate(ev.exchangeDate);

  const renderBody = () => {
    if (!selectedEvent) {
      if (hasAnyEvents) {
        return (
          <div className="timer-status is-empty" aria-label="No upcoming events">
            <CalendarOff className="timer-status-icon" aria-hidden="true" />
            <div className="timer-status-title">No upcoming events</div>
            <p className="timer-status-sub">
              All your joined events have passed their exchange date.
            </p>
          </div>
        );
      }
      return (
        <div className="timer-status is-empty" aria-label="No events joined yet">
          <CalendarOff className="timer-status-icon" aria-hidden="true" />
          <div className="timer-status-title">No events joined yet!</div>
          <p className="timer-status-sub">
            Create an event or join one using an invitation code.
          </p>
        </div>
      );
    }

    const eventNameNode = linkToEvent ? (
      <Link
        to={`/events/${selectedEvent.id}`}
        className="timer-event-name hover:underline"
        title={`Open ${selectedEvent.name}`}
      >
        {selectedEvent.name}
      </Link>
    ) : (
      <span className="timer-event-name">{selectedEvent.name}</span>
    );

    const headerNode = isWorkshop ? (
      <>
        <div className="lab">
          <span>{drawCompleted ? 'Draw status' : 'Countdown'}</span>
          <span>{renderDateLabel(selectedEvent)}</span>
        </div>
        <div className="date timer-event-row">{eventNameNode}</div>
      </>
    ) : (
      <div className="stub-top">
        <div className="min-w-0 flex-1">
          <span className="block">{drawCompleted ? 'Draw status' : 'Gifts out the door'}</span>
          <div className="timer-event-row">{eventNameNode}</div>
        </div>
        <b className="shrink-0">{renderDateLabel(selectedEvent)}</b>
      </div>
    );

    if (drawCompleted) {
      const subText =
        selectedEvent.status === 'EXCHANGE_COMPLETED'
          ? 'This gift exchange has wrapped up.'
          : 'Assignments are sealed — ready to gift!';
      return (
        <>
          {headerNode}
          <div className="timer-status is-complete" role="status" aria-label={`${selectedEvent.name}: Draw Completed!`}>
            <CheckCircle2 className="timer-status-icon" aria-hidden="true" />
            <div className="timer-status-title">Draw Completed!</div>
            <p className="timer-status-sub">{subText}</p>
          </div>
        </>
      );
    }

    if (countdown.state === 'invalid') {
      return (
        <>
          {headerNode}
          <div className="timer-status is-empty" role="status">
            <Clock className="timer-status-icon" aria-hidden="true" />
            <div className="timer-status-title">Date to be announced</div>
            <p className="timer-status-sub">Add a valid exchange date to start the timer.</p>
          </div>
        </>
      );
    }

    if (countdown.state === 'expired') {
      return (
        <>
          {headerNode}
          <div className="timer-status is-expired" role="status">
            <Clock className="timer-status-icon" aria-hidden="true" />
            <div className="timer-status-title">Exchange time reached!</div>
            <p className="timer-status-sub">This event&apos;s scheduled exchange time has passed.</p>
          </div>
        </>
      );
    }

    return (
      <>
        {headerNode}
        <CountdownClockView direction={direction} countdown={countdown} />
      </>
    );
  };

  return (
    <div
      className={containerCls}
      tabIndex={hasCarousel ? 0 : undefined}
      onKeyDown={hasCarousel ? handleKeyDown : undefined}
      aria-roledescription={hasCarousel ? 'carousel' : undefined}
      aria-label={hasCarousel ? 'Event countdown carousel' : 'Event countdown'}
    >
      {renderBody()}

      {hasCarousel && (
        <div className="timer-carousel" aria-label="Switch event countdown">
          <button
            type="button"
            className="timer-nav-btn"
            onClick={onPrev}
            aria-label="Previous event countdown"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <div className="timer-indicators">
            {total <= 8 && (
              <div className="timer-dots" role="tablist" aria-label="Select event">
                {events.map((ev, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show countdown for ${ev.name}`}
                      className={`timer-dot ${active ? 'is-active' : ''}`}
                      onClick={() => onSelectIndex(idx)}
                    />
                  );
                })}
              </div>
            )}
            <span className="timer-count" aria-live="polite">
              {selectedIndex + 1} / {total}
            </span>
          </div>

          <button
            type="button"
            className="timer-nav-btn"
            onClick={onNext}
            aria-label="Next event countdown"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Independent single-event countdown card for /events/:eventId pages.
 * Always derives state exclusively from the passed event — never from Dashboard state.
 */
export function EventCountdownCard({
  event,
  compactTop = true,
  linkToEvent = false,
}: SingleEventCountdownCardProps) {
  const drawCompleted = isEventDrawCompleted(event);
  const countdown = useCountdown(event.exchangeDate, { paused: drawCompleted });

  return (
    <EventCountdownDisplay
      events={[event]}
      selectedEvent={event}
      selectedIndex={0}
      total={1}
      drawCompleted={drawCompleted}
      countdown={countdown}
      onPrev={() => {}}
      onNext={() => {}}
      onSelectIndex={() => {}}
      compactTop={compactTop}
      linkToEvent={linkToEvent}
    />
  );
}

/**
 * Compact inline countdown pill/strip for secondary event views and non-overview tabs.
 * Always driven strictly by the passed event.
 */
export function EventCountdownInline({ event }: { event: Event }) {
  const { direction } = useDirection();
  const drawCompleted = isEventDrawCompleted(event);
  const countdown = useCountdown(event.exchangeDate, { paused: drawCompleted });

  const pillCls =
    direction === 'atelier'
      ? 'inline-flex items-center gap-2 px-3 py-1.5 border border-[#B08A4A]/55 bg-[#FBF5E8] text-[#17402C] text-[11px] tracking-[0.1em]'
      : direction === 'workshop'
      ? 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border-2 border-[#17261E] bg-[#FFF6E7] text-[#17261E] text-xs font-extrabold shadow-[0_2px_0_rgba(0,0,0,0.22)]'
      : 'inline-flex items-center gap-2 px-3 py-1.5 border border-[#E3C07F]/45 bg-[#111C2E]/85 text-[#F4E7CF] text-[11px] tracking-[0.1em]';

  if (drawCompleted) {
    return (
      <span className={pillCls} role="status">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="uppercase font-semibold">Draw Completed!</span>
      </span>
    );
  }

  if (countdown.state === 'invalid') {
    return (
      <span className={pillCls} role="status">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Date TBD</span>
      </span>
    );
  }

  if (countdown.state === 'expired') {
    return (
      <span className={pillCls} role="status">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Exchange time reached!</span>
      </span>
    );
  }

  const formatted = countdown.showDays
    ? `${countdown.days} days : ${countdown.hours} hrs : ${countdown.mins} mins : ${countdown.secs} secs`
    : `${countdown.hours} : ${countdown.mins} : ${countdown.secs}`;

  return (
    <span
      className={pillCls}
      role="timer"
      aria-label={`${event.name}: ${formatCountdownAccessibleLabel(countdown)}`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
      <span className="font-semibold tabular-nums">{formatted}</span>
    </span>
  );
}
