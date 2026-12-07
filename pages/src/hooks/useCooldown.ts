import { useEffect, useState } from 'react';

export function useCooldown(seconds = 120) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (remaining === null) return;
    const timer = setTimeout(() => setRemaining(remaining > 1 ? remaining - 1 : null), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    label: remaining === null ? null : `AGUARDE ${pad(Math.floor(remaining / 60))}:${pad(remaining % 60)}`,
    start: () => setRemaining(seconds),
  };
}
