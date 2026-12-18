import { useEffect, useState } from 'react';

function pad(n: number): string {
  return (n < 10 ? '0' : '') + n;
}

export function getNearestExchangeEvent<T extends { exchangeDate: string }>(
  events: T[],
  now: number = Date.now()
): T | undefined {
  const upcoming = events
    .filter((e) => {
      const t = new Date(e.exchangeDate).getTime();
      return !Number.isNaN(t) && t > now;
    })
    .sort((a, b) => new Date(a.exchangeDate).getTime() - new Date(b.exchangeDate).getTime());

  return upcoming[0];
}

function computeParts(targetTime: number, now: number) {
  let ms = targetTime - now;
  if (Number.isNaN(ms) || ms < 0) ms = 0;
  const total = Math.floor(ms / 1000);
  return {
    hours: pad(Math.floor(total / 3600)),
    mins: pad(Math.floor((total % 3600) / 60)),
    secs: pad(total % 60),
  };
}

export function useCountdown(targetIso?: string) {
  const [parts, setParts] = useState({ hours: '00', mins: '00', secs: '00' });

  useEffect(() => {
    const targetTime = targetIso ? new Date(targetIso).getTime() : NaN;

    function update() {
      setParts(computeParts(targetTime, Date.now()));
    }

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return parts;
}

export function useNearestEventCountdown<T extends { exchangeDate: string }>(events: T[]) {
  const [state, setState] = useState<{
    nextUpcoming: T | undefined;
    countdown: { hours: string; mins: string; secs: string };
  }>(() => {
    const now = Date.now();
    const next = getNearestExchangeEvent(events, now);
    const targetTime = next ? new Date(next.exchangeDate).getTime() : NaN;
    return {
      nextUpcoming: next,
      countdown: computeParts(targetTime, now),
    };
  });

  useEffect(() => {
    function update() {
      const now = Date.now();
      const next = getNearestExchangeEvent(events, now);
      const targetTime = next ? new Date(next.exchangeDate).getTime() : NaN;
      setState({
        nextUpcoming: next,
        countdown: computeParts(targetTime, now),
      });
    }

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [events]);

  return state;
}
