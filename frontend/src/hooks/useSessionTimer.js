// src/hooks/useSessionTimer.js
import { useEffect, useState } from 'react';

function parseServerTime(ts) {
  if (!ts) return NaN;
  const s = String(ts);
  const hasZone = /[zZ]|[+\-]\d{2}:\d{2}$/.test(s); // 'Z' or +HH:MM/-HH:MM
  return new Date(hasZone ? s : `${s}Z`).getTime(); // assume UTC if no zone
}

export default function useSessionTimer(activeSession) {
  const [duration, setDuration] = useState('00:00:00');

  useEffect(() => {
    const startMs = parseServerTime(activeSession?.start_time);
    const ended = !!activeSession?.end_time;

    if (!Number.isFinite(startMs) || ended) {
      setDuration('00:00:00');
      return;
    }

    const tick = () => {
      const diff = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      const h = Math.floor(diff / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = diff % 60;
      setDuration(
        `${h.toString().padStart(2,'0')}:`+
        `${m.toString().padStart(2,'0')}:`+
        `${s.toString().padStart(2,'0')}`
      );
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeSession?.start_time, activeSession?.end_time]);

  return duration;
}
