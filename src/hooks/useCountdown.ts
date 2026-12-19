import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Event } from '../types';

export type CountdownState = 'counting' | 'expired' | 'invalid';

export interface CountdownParts {
  days: string;
  hours: string;
  mins: string;
  secs: string;
  totalSeconds: number;
  showDays: boolean;
  state: CountdownState;
}

const SECONDS_PER_DAY = 86400;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_MINUTE = 60;

function pad(n: number): string {
  const safe = Math.max(0, Math.floor(n));
  return (safe < 10 ? '0' : '') + safe;
}

export function isEventDrawCompleted(event?: Pick<Event, 'status'> | null): boolean {
  if (!event) return false;
  return event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED';
}

export function parseEventTimestamp(iso?: string): number {
  if (!iso || !iso.trim()) return NaN;
  const ts = new Date(iso).getTime();
  return Number.isFinite(ts) ? ts : NaN;
}

export function computeCountdownParts(
  targetIso?: string,
  now: number = Date.now()
): CountdownParts {
  const targetTime = parseEventTimestamp(targetIso);
  if (Number.isNaN(targetTime)) {
    return {
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      totalSeconds: 0,
      showDays: false,
      state: 'invalid',
    };
  }

  const ms = targetTime - now;
  if (ms <= 0) {
    return {
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      totalSeconds: 0,
      showDays: false,
      state: 'expired',
    };
  }

  const totalSeconds = Math.floor(ms / 1000);
  if (totalSeconds === 0) {
    return {
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      totalSeconds: 0,
      showDays: false,
      state: 'expired',
    };
  }

  const showDays = totalSeconds >= SECONDS_PER_DAY;
  const daysNum = Math.floor(totalSeconds / SECONDS_PER_DAY);
  const hoursNum = Math.floor((totalSeconds % SECONDS_PER_DAY) / SECONDS_PER_HOUR);
  const minsNum = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const secsNum = totalSeconds % SECONDS_PER_MINUTE;

  return {
    days: pad(daysNum),
    hours: pad(hoursNum),
    mins: pad(minsNum),
    secs: pad(secsNum),
    totalSeconds,
    showDays,
    state: 'counting',
  };
}

export function formatCountdownAccessibleLabel(parts: CountdownParts): string {
  if (parts.state === 'invalid') return 'Exchange date unavailable';
  if (parts.state === 'expired') return 'Exchange date reached';
  if (parts.showDays) {
    return `${parts.days} days : ${parts.hours} hrs : ${parts.mins} mins : ${parts.secs} secs remaining`;
  }
  return `${parts.hours} hrs : ${parts.mins} mins : ${parts.secs} secs remaining`;
}

export function getNearestExchangeEvent<
  T extends { exchangeDate: string; status?: Event['status'] }
>(events: T[], now: number = Date.now()): T | undefined {
  const upcoming = events
    .filter((e) => {
      if (e.status === 'DRAW_COMPLETED' || e.status === 'EXCHANGE_COMPLETED') {
        return false;
      }
      const t = parseEventTimestamp(e.exchangeDate);
      return !Number.isNaN(t) && t > now;
    })
    .sort((a, b) => parseEventTimestamp(a.exchangeDate) - parseEventTimestamp(b.exchangeDate));

  return upcoming[0];
}

/**
 * Orders events for the Dashboard countdown carousel:
 * 1. Upcoming events whose draw is not yet completed (closest exchangeDate first)
 * 2. Upcoming events whose draw is completed (closest exchangeDate first)
 * 3. Past/invalid-date events whose draw is not yet completed (most recent first)
 * 4. Past completed events (most recent first)
 */
export function sortEventsForCountdown(events: Event[], now: number = Date.now()): Event[] {
  const rank = (e: Event): number => {
    const t = parseEventTimestamp(e.exchangeDate);
    const isFuture = !Number.isNaN(t) && t > now;
    const done = isEventDrawCompleted(e);
    if (!done && isFuture) return 0;
    if (done && isFuture) return 1;
    if (!done && !isFuture) return 2;
    return 3;
  };

  return events.slice().sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;

    const ta = parseEventTimestamp(a.exchangeDate);
    const tb = parseEventTimestamp(b.exchangeDate);
    const aValid = !Number.isNaN(ta);
    const bValid = !Number.isNaN(tb);
    if (aValid && !bValid) return -1;
    if (!aValid && bValid) return 1;
    if (!aValid && !bValid) return a.id.localeCompare(b.id);

    // Upcoming tiers sort soonest first; past tiers sort most recent first.
    if (ra <= 1) return ta - tb;
    return tb - ta;
  });
}

export interface UseCountdownOptions {
  paused?: boolean;
}

export function useCountdown(
  targetIso?: string,
  options?: UseCountdownOptions
): CountdownParts {
  const paused = Boolean(options?.paused);

  const [parts, setParts] = useState<CountdownParts>(() =>
    paused
      ? {
          days: '00',
          hours: '00',
          mins: '00',
          secs: '00',
          totalSeconds: 0,
          showDays: false,
          state: 'expired',
        }
      : computeCountdownParts(targetIso)
  );

  useEffect(() => {
    if (paused) {
      setParts({
        days: '00',
        hours: '00',
        mins: '00',
        secs: '00',
        totalSeconds: 0,
        showDays: false,
        state: 'expired',
      });
      return;
    }

    const initial = computeCountdownParts(targetIso);
    setParts(initial);

    if (initial.state !== 'counting') {
      return;
    }

    const id = window.setInterval(() => {
      const next = computeCountdownParts(targetIso);
      setParts(next);
      if (next.state !== 'counting') {
        window.clearInterval(id);
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [targetIso, paused]);

  return parts;
}

export function useEventCarousel(events: Event[]) {
  // Re-order deterministically whenever the event list itself changes.
  // Keep user's explicit selection anchored by event ID so it never jumps on tick.
  const orderedEvents = useMemo(() => sortEventsForCountdown(events), [events]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    () => orderedEvents[0]?.id ?? null
  );

  useEffect(() => {
    setSelectedEventId((prev) => {
      if (prev && orderedEvents.some((ev) => ev.id === prev)) {
        return prev;
      }
      return orderedEvents[0]?.id ?? null;
    });
  }, [orderedEvents]);

  const selectedIndex = useMemo(() => {
    if (orderedEvents.length === 0) return -1;
    const idx = orderedEvents.findIndex((ev) => ev.id === selectedEventId);
    return idx >= 0 ? idx : 0;
  }, [orderedEvents, selectedEventId]);

  const selectedEvent = selectedIndex >= 0 ? orderedEvents[selectedIndex] : undefined;
  const drawCompleted = isEventDrawCompleted(selectedEvent);

  const countdown = useCountdown(selectedEvent?.exchangeDate, {
    paused: !selectedEvent || drawCompleted,
  });

  const selectPrev = useCallback(() => {
    if (orderedEvents.length <= 1) return;
    const prevIdx = (selectedIndex - 1 + orderedEvents.length) % orderedEvents.length;
    setSelectedEventId(orderedEvents[prevIdx].id);
  }, [orderedEvents, selectedIndex]);

  const selectNext = useCallback(() => {
    if (orderedEvents.length <= 1) return;
    const nextIdx = (selectedIndex + 1) % orderedEvents.length;
    setSelectedEventId(orderedEvents[nextIdx].id);
  }, [orderedEvents, selectedIndex]);

  const selectByIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= orderedEvents.length) return;
      setSelectedEventId(orderedEvents[index].id);
    },
    [orderedEvents]
  );

  return {
    orderedEvents,
    selectedEvent,
    selectedIndex,
    total: orderedEvents.length,
    drawCompleted,
    countdown,
    selectPrev,
    selectNext,
    selectByIndex,
  };
}

export function useNearestEventCountdown<
  T extends { exchangeDate: string; status?: Event['status'] }
>(events: T[]) {
  const [nextUpcoming, setNextUpcoming] = useState<T | undefined>(() =>
    getNearestExchangeEvent(events)
  );

  useEffect(() => {
    setNextUpcoming(getNearestExchangeEvent(events));
  }, [events]);

  const countdown = useCountdown(nextUpcoming?.exchangeDate, {
    paused: !nextUpcoming,
  });

  useEffect(() => {
    if (nextUpcoming && countdown.state === 'expired') {
      setNextUpcoming(getNearestExchangeEvent(events));
    }
  }, [countdown.state, events, nextUpcoming]);

  return {
    nextUpcoming,
    countdown,
  };
}
