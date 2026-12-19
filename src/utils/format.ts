import type { Event, EventStatus, WishlistPriority } from '../types';

export function formatMoney(amount: number, currency = 'INR'): string {
  const symbols: Record<string, string> = {
    INR: '₹',
    USD: '$',
    GBP: '£',
    EUR: '€',
  };
  const sym = symbols[currency] ?? `${currency} `;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${sym}${Math.round(amount).toLocaleString(locale)}`;
}

export function formatBudgetRange(
  budget: number,
  currency = 'INR',
  budgetMin?: number
): string {
  if (budgetMin !== undefined && budgetMin > 0 && budgetMin < budget) {
    return `${formatMoney(budgetMin, currency)}–${formatMoney(budget, currency)}`;
  }
  return formatMoney(budget, currency);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatDayMonth(iso: string): { dayMonth: string; weekday: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { dayMonth: iso, weekday: '' };
  const day = d.getDate();
  const month = d.toLocaleDateString('en-GB', { month: 'short' });
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'long' });
  return { dayMonth: `${day} ${month}`, weekday };
}

export function formatNumberWord(n: number): string {
  const words = [
    'Zero',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
  ];
  return words[n] ?? String(n);
}

export type EventCategory = 'running' | 'draw_completed' | 'closed';

export interface EventSummary {
  running: Event[];
  drawCompleted: Event[];
  closed: Event[];
  upcoming: Event[];
  counts: {
    running: number;
    drawCompleted: number;
    closed: number;
  };
}

export function hasEventExchangePassed(
  event: Pick<Event, 'exchangeDate'>,
  now: number = Date.now()
): boolean {
  if (!event.exchangeDate || !event.exchangeDate.trim()) return false;
  const exchangeTime = new Date(event.exchangeDate).getTime();
  return Number.isFinite(exchangeTime) && exchangeTime <= now;
}

export function classifyEvent(
  event: Pick<Event, 'status' | 'exchangeDate'>,
  now: number = Date.now()
): EventCategory {
  if (hasEventExchangePassed(event, now)) return 'closed';
  if (event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED') {
    return 'draw_completed';
  }
  return 'running';
}

export function partitionEvents(
  events: Event[],
  now: number = Date.now()
): EventSummary {
  const running: Event[] = [];
  const drawCompleted: Event[] = [];
  const closed: Event[] = [];
  const upcoming: Event[] = [];

  for (const ev of events) {
    const category = classifyEvent(ev, now);
    if (category === 'closed') {
      closed.push(ev);
    } else if (category === 'draw_completed') {
      drawCompleted.push(ev);
      upcoming.push(ev);
    } else {
      running.push(ev);
      upcoming.push(ev);
    }
  }

  return {
    running,
    drawCompleted,
    closed,
    upcoming,
    counts: {
      running: running.length,
      drawCompleted: drawCompleted.length,
      closed: closed.length,
    },
  };
}

export function formatEventSummaryStats(counts: EventSummary['counts']): string {
  return `${counts.running} Running | ${counts.drawCompleted} Draw Completed | ${counts.closed} Closed`;
}

export function isEventRegistrationClosed(
  event: Pick<Event, 'status' | 'registrationClosed' | 'exchangeDate'>
): boolean {
  const exchangeTime = new Date(event.exchangeDate).getTime();
  return (
    event.status === 'DRAW_COMPLETED' ||
    event.status === 'EXCHANGE_COMPLETED' ||
    Boolean(event.registrationClosed) ||
    (!Number.isNaN(exchangeTime) && Date.now() > exchangeTime)
  );
}

export function formatEventStatusLabel(status: EventStatus, registrationClosed?: boolean): string {
  if (status === 'DRAFT') return 'Draft';
  if (status === 'REGISTRATION_OPEN') {
    return registrationClosed ? 'Registration closed' : 'Registration open';
  }
  if (status === 'DRAW_COMPLETED') return 'Draw completed';
  return 'Exchange completed';
}

export function priorityToStars(priority: WishlistPriority): number {
  if (priority === 'HIGH') return 3;
  if (priority === 'MEDIUM') return 2;
  return 1;
}

export function starsToPriority(stars: number): WishlistPriority {
  if (stars >= 3) return 'HIGH';
  if (stars === 2) return 'MEDIUM';
  return 'LOW';
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function toDateInputValue(iso: string): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}
