import { useEffect, useRef, useCallback } from 'react';
import { useSongStore } from '../store/useSongStore';

/**
 * Manages the writing session timer using Date.now() deltas.
 * Does NOT drift when tabs are backgrounded — on each frame it
 * recomputes elapsed = now - start.
 */
export function useWritingSession({
    active,
    durationSeconds,
    onComplete,
}: {
    active: boolean;
    durationSeconds: number;
    onComplete: () => void;
}) {
    const tickWritingTimer = useSongStore(s => s.tickWritingTimer);
    const startRef = useRef<number | null>(null);
    const completedRef = useRef(false);
    const rafRef = useRef<number | null>(null);

    const stop = useCallback(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
    }, []);

    useEffect(() => {
        if (!active) {
            startRef.current = null;
            completedRef.current = false;
            stop();
            return;
        }

        startRef.current = Date.now();
        completedRef.current = false;
        const totalMs = durationSeconds * 1000;

        const loop = () => {
            if (startRef.current === null) return;
            const elapsed = Date.now() - startRef.current;
            const clamped = Math.min(elapsed, totalMs);
            tickWritingTimer(clamped);

            if (elapsed >= totalMs) {
                if (!completedRef.current) {
                    completedRef.current = true;
                    onComplete();
                }
                return;
            }
            rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);

        // Handle wake-from-background: RAF pauses, so re-check on visibility
        const onVis = () => {
            if (document.hidden || startRef.current === null || completedRef.current) return;
            const elapsed = Date.now() - startRef.current;
            if (elapsed >= totalMs) {
                tickWritingTimer(totalMs);
                completedRef.current = true;
                onComplete();
            } else {
                // Resume the loop
                if (rafRef.current) cancelAnimationFrame(rafRef.current);
                rafRef.current = requestAnimationFrame(loop);
            }
        };
        document.addEventListener('visibilitychange', onVis);

        return () => {
            stop();
            document.removeEventListener('visibilitychange', onVis);
        };
        // We intentionally only re-run on active/duration — onComplete is captured fresh via ref pattern would be overkill here
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active, durationSeconds]);
}
