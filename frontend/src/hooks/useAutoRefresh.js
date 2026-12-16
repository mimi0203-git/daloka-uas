import { useEffect, useRef } from 'react';

/**
 * Triggers periodic silent background refresh while the document is visible,
 * and optionally refreshes when the user returns focus to the browser tab.
 */
export default function useAutoRefresh(
  callback,
  { intervalMs = 30000, enabled = true, refreshOnFocus = true, minFocusGapMs = 3000 } = {}
) {
  const savedCallback = useRef(callback);
  const lastRunRef = useRef(0);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    const run = () => {
      if (document.visibilityState !== 'visible') return;
      lastRunRef.current = Date.now();
      savedCallback.current();
    };

    const timer = setInterval(run, intervalMs);

    const handleReturn = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastRunRef.current < minFocusGapMs) return;
      run();
    };

    if (refreshOnFocus) {
      window.addEventListener('focus', handleReturn);
      document.addEventListener('visibilitychange', handleReturn);
    }

    return () => {
      clearInterval(timer);
      if (refreshOnFocus) {
        window.removeEventListener('focus', handleReturn);
        document.removeEventListener('visibilitychange', handleReturn);
      }
    };
  }, [intervalMs, enabled, refreshOnFocus, minFocusGapMs]);
}
