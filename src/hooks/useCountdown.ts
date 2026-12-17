import { useEffect, useState } from 'react';

function pad(n: number): string {
  return (n < 10 ? '0' : '') + n;
}

export function useCountdown(targetIso?: string) {
  const [parts, setParts] = useState({ days: '02', hours: '14', mins: '36' });

  useEffect(() => {
    const targetTime = targetIso ? new Date(targetIso).getTime() : new Date(2026, 11, 18, 18, 0, 0).getTime();

    function update() {
      let ms = targetTime - Date.now();
      if (Number.isNaN(ms) || ms < 0) ms = 0;
      const total = Math.floor(ms / 1000);
      setParts({
        days: pad(Math.floor(total / 86400)),
        hours: pad(Math.floor((total % 86400) / 3600)),
        mins: pad(Math.floor((total % 3600) / 60)),
      });
    }

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return parts;
}
