import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import * as Tone from 'tone';
import { useSongStore } from '../../store/useSongStore';
import { useWritingSession } from '../../hooks/useWritingSession';
import { TypewriterInput } from './TypewriterInput';
import { initAudio, playChordSustained } from '../../utils/audioEngine';

/**
 * Fullscreen analog writing surface.
 * - 3-2-1 countdown → writing phase
 * - Timer counts down with Date.now() deltas (no pause)
 * - Typewriter-only input (forward flow, strikethrough on backspace)
 * - Subtle "ink rising" bar shows elapsed time
 * - Ding + transition to results when time runs out
 */
export const WritingChallenge: React.FC = () => {
    const writingPhase = useSongStore(s => s.writingPhase);
    const challenge = useSongStore(s => s.activeChallenge);
    const tokens = useSongStore(s => s.tokens);
    const elapsed = useSongStore(s => s.writingElapsedMs);
    const appendToken = useSongStore(s => s.appendToken);
    const strikeLast = useSongStore(s => s.strikeLastToken);
    const setPhase = useSongStore(s => s.setWritingPhase);
    const abandon = useSongStore(s => s.abandonChallenge);

    const [count, setCount] = useState(3);
    const dingRef = useRef<Tone.Synth | null>(null);
    const releaseRef = useRef<(() => void) | null>(null);

    // ESC to abandon
    useEffect(() => {
        if (writingPhase !== 'countdown' && writingPhase !== 'writing') return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') abandon();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [writingPhase, abandon]);

    // Countdown: 3 → 2 → 1 → go
    useEffect(() => {
        if (writingPhase !== 'countdown') return;
        setCount(3);
        let n = 3;
        const id = setInterval(() => {
            n -= 1;
            if (n <= 0) {
                clearInterval(id);
                setPhase('writing');
            } else {
                setCount(n);
            }
        }, 1000);
        return () => clearInterval(id);
    }, [writingPhase, setPhase]);

    // Start sustained chord for mystery chord prompt
    useEffect(() => {
        if (writingPhase !== 'writing' || !challenge?.chord) return;
        let cancelled = false;
        (async () => {
            await initAudio();
            if (cancelled) return;
            const release = await playChordSustained(challenge.chord!.notes);
            if (cancelled) {
                release?.();
                return;
            }
            releaseRef.current = release;
        })();
        return () => {
            cancelled = true;
            releaseRef.current?.();
            releaseRef.current = null;
        };
    }, [writingPhase, challenge]);

    // Timer
    const handleComplete = async () => {
        // Ding
        try {
            await initAudio();
            if (!dingRef.current) {
                dingRef.current = new Tone.Synth({
                    oscillator: { type: 'sine' },
                    envelope: { attack: 0.005, decay: 0.3, sustain: 0.1, release: 1.2 },
                }).toDestination();
            }
            dingRef.current.triggerAttackRelease('C6', '8n');
            setTimeout(() => dingRef.current?.triggerAttackRelease('G6', '8n'), 180);
        } catch (e) {
            console.warn('[writing] ding failed', e);
        }
        releaseRef.current?.();
        releaseRef.current = null;
        setPhase('results');
    };

    useWritingSession({
        active: writingPhase === 'writing' && !!challenge,
        durationSeconds: challenge?.durationSeconds ?? 0,
        onComplete: handleComplete,
    });

    const totalMs = (challenge?.durationSeconds ?? 0) * 1000;
    const remainingMs = Math.max(0, totalMs - elapsed);
    const pctElapsed = totalMs > 0 ? Math.min(1, elapsed / totalMs) : 0;
    const urgent = pctElapsed > 0.8;

    const wordCount = useMemo(
        () => tokens.filter(t => !t.struck && t.text.trim()).length,
        [tokens]
    );
    const elapsedMin = Math.max(elapsed / 60000, 1 / 60);
    const wpm = Math.round(wordCount / elapsedMin);
    const target = challenge?.targetWords ?? 0;

    if (writingPhase !== 'countdown' && writingPhase !== 'writing') return null;
    if (!challenge) return null;

    const min = Math.floor(remainingMs / 60000);
    const sec = Math.floor((remainingMs % 60000) / 1000);
    const timeStr = `${min}:${String(sec).padStart(2, '0')}`;

    return createPortal(
        <div className="fixed inset-0 z-[960] bg-[#f4efe4] flex flex-col animate-in fade-in duration-300">
            {/* Subtle vignette */}
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_rgba(0,0,0,0.12)]" />

            {/* Ink-rise bar — subtle visual of elapsed time at the bottom */}
            <div
                className={clsx(
                    'absolute bottom-0 left-0 right-0 pointer-events-none transition-colors duration-700',
                    urgent ? 'bg-gradient-to-t from-red-900/20 to-transparent' : 'bg-gradient-to-t from-amber-900/10 to-transparent'
                )}
                style={{ height: `${pctElapsed * 35}%` }}
            />

            {/* Header */}
            <div className="relative shrink-0 px-6 sm:px-10 pt-6 pb-4 flex items-start justify-between border-b border-[#d4cbb8]">
                <div className="flex-1 pr-4">
                    <div className="text-[11px] uppercase tracking-[0.2em] text-[#8a7a5e] mb-1 font-mono">
                        {challenge.tier === 'mystery' ? 'Mystery Challenge' : `${challenge.durationSeconds / 60}-Minute Challenge`}
                    </div>
                    <h2 className="font-mono text-[15px] sm:text-base text-[#2a2118] leading-snug max-w-2xl">
                        {challenge.prompt}
                    </h2>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                    {/* Timer */}
                    <div
                        className={clsx(
                            'font-mono text-3xl sm:text-4xl font-bold tabular-nums transition-colors',
                            urgent ? 'text-red-800 animate-pulse' : 'text-[#2a2118]'
                        )}
                    >
                        {timeStr}
                    </div>
                    {/* WPM + progress */}
                    <div className="font-mono text-[11px] text-[#8a7a5e] tabular-nums">
                        {wordCount}/{target} words · {wpm} wpm
                    </div>
                    <button
                        onClick={abandon}
                        className="mt-2 p-1.5 rounded-full text-[#8a7a5e] hover:text-[#2a2118] hover:bg-black/5 transition-colors"
                        title="Abandon challenge"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Writing surface */}
            <div className="relative flex-1 overflow-hidden">
                {writingPhase === 'countdown' ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div key={count} className="text-[120px] font-mono font-bold text-[#2a2118] animate-in zoom-in-50 fade-in">
                            {count}
                        </div>
                    </div>
                ) : (
                    <TypewriterInput
                        tokens={tokens}
                        onWord={appendToken}
                        onStrike={strikeLast}
                    />
                )}
            </div>

            {/* Footer hint */}
            <div className="shrink-0 px-6 py-2 text-center font-mono text-[10px] text-[#a8987a] border-t border-[#d4cbb8]">
                Ink only. Backspace strikes through — it never erases. First thought, best thought.
            </div>
        </div>,
        document.body
    );
};
