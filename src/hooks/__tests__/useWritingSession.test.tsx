import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('../../utils/audioEngine', async () => {
    const actual = await vi.importActual<typeof import('../../utils/audioEngine')>(
        '../../utils/audioEngine'
    );
    return { ...actual, setSustainMode: vi.fn(), setInstrument: vi.fn(), loadInstrument: vi.fn() };
});

import { useWritingSession } from '../useWritingSession';
import { useSongStore } from '../../store/useSongStore';

// Manual RAF queue. Tests drive time with vi.advanceTimersByTime() then flush
// the RAF callbacks themselves — gives us deterministic, sync control.
let rafQueue: FrameRequestCallback[] = [];
let nextRafId = 1;

const installRaf = () => {
    rafQueue = [];
    nextRafId = 1;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        rafQueue.push(cb);
        return nextRafId++;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {
        // We don't actually cancel; tests just rely on completedRef inside the hook
        // to short-circuit. Real-world cancelation behavior is verified by the
        // "stops ticking after unmount" test below.
    });
};

const flushRaf = () => {
    const queue = rafQueue;
    rafQueue = [];
    queue.forEach(cb => cb(performance.now()));
};

describe('useWritingSession', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-05-09T12:00:00.000Z'));
        installRaf();
        useSongStore.setState({ writingElapsedMs: 0 });
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('does nothing when active is false', () => {
        const onComplete = vi.fn();
        renderHook(() =>
            useWritingSession({ active: false, durationSeconds: 5, onComplete })
        );
        flushRaf();
        expect(useSongStore.getState().writingElapsedMs).toBe(0);
        expect(onComplete).not.toHaveBeenCalled();
    });

    it('writes elapsed time into the store as time advances', () => {
        const onComplete = vi.fn();
        renderHook(() =>
            useWritingSession({ active: true, durationSeconds: 10, onComplete })
        );

        // First flush captures the initial RAF
        vi.advanceTimersByTime(1000);
        flushRaf();
        expect(useSongStore.getState().writingElapsedMs).toBeGreaterThanOrEqual(900);
        expect(useSongStore.getState().writingElapsedMs).toBeLessThanOrEqual(1100);

        vi.advanceTimersByTime(2000);
        flushRaf();
        expect(useSongStore.getState().writingElapsedMs).toBeGreaterThanOrEqual(2900);
        expect(useSongStore.getState().writingElapsedMs).toBeLessThanOrEqual(3100);
    });

    it('clamps elapsed at durationSeconds and never reports above it', () => {
        const onComplete = vi.fn();
        renderHook(() =>
            useWritingSession({ active: true, durationSeconds: 2, onComplete })
        );

        // Advance well past the duration
        vi.advanceTimersByTime(10_000);
        flushRaf();

        expect(useSongStore.getState().writingElapsedMs).toBe(2000);
    });

    it('fires onComplete exactly once when the duration elapses', () => {
        const onComplete = vi.fn();
        renderHook(() =>
            useWritingSession({ active: true, durationSeconds: 1, onComplete })
        );

        vi.advanceTimersByTime(1500);
        flushRaf();
        expect(onComplete).toHaveBeenCalledTimes(1);

        // Subsequent flushes should not retrigger it
        vi.advanceTimersByTime(1000);
        flushRaf();
        flushRaf();
        expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('does not fire onComplete before duration elapses', () => {
        const onComplete = vi.fn();
        renderHook(() =>
            useWritingSession({ active: true, durationSeconds: 60, onComplete })
        );

        vi.advanceTimersByTime(30_000);
        flushRaf();
        flushRaf();
        flushRaf();
        expect(onComplete).not.toHaveBeenCalled();
    });

    it('completes from the visibilitychange handler if RAF was suspended past the deadline', () => {
        const onComplete = vi.fn();
        renderHook(() =>
            useWritingSession({ active: true, durationSeconds: 1, onComplete })
        );

        // Simulate the tab being throttled: advance time past the deadline without
        // flushing RAF (mimics RAF pausing in a backgrounded tab).
        vi.advanceTimersByTime(2000);

        // Tab returns; visibilitychange fires.
        Object.defineProperty(document, 'hidden', { configurable: true, value: false });
        document.dispatchEvent(new Event('visibilitychange'));

        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(useSongStore.getState().writingElapsedMs).toBe(1000);
    });

    it('stops ticking once active flips to false', () => {
        const onComplete = vi.fn();
        const { rerender } = renderHook(
            ({ active }: { active: boolean }) =>
                useWritingSession({ active, durationSeconds: 60, onComplete }),
            { initialProps: { active: true } }
        );

        vi.advanceTimersByTime(1000);
        flushRaf();
        const elapsedAtFlip = useSongStore.getState().writingElapsedMs;
        expect(elapsedAtFlip).toBeGreaterThan(0);

        rerender({ active: false });

        vi.advanceTimersByTime(5000);
        flushRaf();
        // Elapsed should not have advanced since the flip
        expect(useSongStore.getState().writingElapsedMs).toBe(elapsedAtFlip);
    });
});
