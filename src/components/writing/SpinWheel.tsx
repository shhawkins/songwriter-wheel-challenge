import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, BarChart3 } from 'lucide-react';
import { WHEEL_SEGMENTS, rollChallenge } from '../../lib/prompts';
import { getWheelColors } from '../../utils/musicTheory';
import { useSongStore } from '../../store/useSongStore';

interface SpinWheelProps {
    isOpen: boolean;
    onClose: () => void;
    onOpenDashboard: () => void;
}

const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const;
const SEG = 12;
const SEG_ANGLE = 30;

const wedgePath = (center: number, halfDeg: number, r1: number, r2: number) => {
    const sa = ((center - halfDeg - 90) * Math.PI) / 180;
    const ea = ((center + halfDeg - 90) * Math.PI) / 180;
    const p = (r: number, a: number) => `${50 + r * Math.cos(a)} ${50 + r * Math.sin(a)}`;
    return `M ${p(r1, sa)} L ${p(r2, sa)} A ${r2} ${r2} 0 0 1 ${p(r2, ea)} L ${p(r1, ea)} A ${r1} ${r1} 0 0 0 ${p(r1, sa)}`;
};

/**
 * Fullscreen challenge wheel. Visual and physics lifted from the mini chord
 * wheel in OnboardingTooltip: 3-ring rainbow, drag-to-spin momentum with
 * friction decay. The center hub shows the challenge tier passing under
 * the pointer (instead of a key letter). When momentum drops below
 * threshold, the top segment locks in and the challenge fires.
 */
export const SpinWheel: React.FC<SpinWheelProps> = ({ isOpen, onClose, onOpenDashboard }) => {
    const startChallenge = useSongStore(s => s.startChallenge);

    const sliceColors = useMemo(() => {
        const theme = getWheelColors();
        return KEYS.map(k => theme[k]);
    }, []);

    // Physics state — mirrors OnboardingTooltip
    const [rotation, setRotation] = useState(0);
    const [velocity, setVelocity] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [hasSpun, setHasSpun] = useState(false);
    const [landed, setLanded] = useState(false);

    const lastAngle = useRef(0);
    const lastTs = useRef(0);
    const rafRef = useRef<number | null>(null);
    const fireRef = useRef<number | null>(null);

    // Which segment is under the top pointer right now
    const normalized = ((rotation % 360) + 360) % 360;
    const topIndex = (SEG - (Math.round(normalized / SEG_ANGLE) % SEG)) % SEG;
    const topSeg = WHEEL_SEGMENTS[topIndex];

    useEffect(() => {
        if (isOpen) {
            setExpanded(false);
            setRotation(0);
            setVelocity(0);
            setHasSpun(false);
            setLanded(false);
            const t = requestAnimationFrame(() => setExpanded(true));
            const onKey = (e: KeyboardEvent) => {
                if (e.key === 'Escape') onClose();
            };
            window.addEventListener('keydown', onKey);
            return () => {
                cancelAnimationFrame(t);
                window.removeEventListener('keydown', onKey);
            };
        }
        if (fireRef.current) window.clearTimeout(fireRef.current);
    }, [isOpen, onClose]);

    // Momentum decay loop (friction = 0.98, matches onboarding)
    useEffect(() => {
        if (isDragging) return;
        if (Math.abs(velocity) < 0.1) {
            if (hasSpun && !landed) {
                setLanded(true);
                const snap = Math.round(rotation / SEG_ANGLE) * SEG_ANGLE;
                setRotation(snap);
                fireRef.current = window.setTimeout(() => {
                    const n = ((snap % 360) + 360) % 360;
                    const idx = (SEG - (Math.round(n / SEG_ANGLE) % SEG)) % SEG;
                    startChallenge(rollChallenge(WHEEL_SEGMENTS[idx].tier));
                }, 900);
            }
            return;
        }
        const loop = () => {
            setRotation(prev => prev + velocity);
            setVelocity(v => v * 0.98);
            rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
        return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    }, [isDragging, velocity, hasSpun, landed, rotation, startChallenge]);

    useEffect(() => () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (fireRef.current) window.clearTimeout(fireRef.current);
    }, []);

    const angleAt = (el: HTMLElement, cx: number, cy: number) => {
        const r = el.getBoundingClientRect();
        return Math.atan2(cy - (r.top + r.height / 2), cx - (r.left + r.width / 2)) * 180 / Math.PI;
    };

    const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
        if (landed) return;
        setIsDragging(true);
        setVelocity(0);
        const cx = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const cy = 'touches' in e ? e.touches[0].clientY : e.clientY;
        lastAngle.current = angleAt(e.currentTarget as HTMLElement, cx, cy);
        lastTs.current = Date.now();
    };

    const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDragging || landed) return;
        const cx = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const cy = 'touches' in e ? e.touches[0].clientY : e.clientY;
        const curr = angleAt(e.currentTarget as HTMLElement, cx, cy);
        let d = curr - lastAngle.current;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        setRotation(prev => prev + d);
        const now = Date.now();
        const dt = now - lastTs.current;
        if (dt > 0 && Math.abs(d) > 0.1) setVelocity(d * (16.67 / dt));
        lastAngle.current = curr;
        lastTs.current = now;
    };

    const handleEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);
        if (Math.abs(velocity) > 4) setHasSpun(true);
    };

    const autoSpin = useCallback(() => {
        if (isDragging || landed || hasSpun) return;
        setVelocity((14 + Math.random() * 10) * (Math.random() < 0.5 ? -1 : 1));
        setHasSpun(true);
    }, [isDragging, landed, hasSpun]);

    if (!isOpen) return null;

    // Highlight pattern from onboarding: inner ring lights neighbours, middle
    // lights tonic+1, outer lights tonic only — but relative to topIndex.
    const rel = (i: number) => ((i - topIndex) % SEG + SEG) % SEG;
    const innerHi = (i: number) => { const r = rel(i); return r === 0 || r === 1 || r === 11; };
    const midAHi = (i: number) => { const r = rel(i); return r === 0 || r === 1; };
    const midBHi = (i: number) => rel(i) === 0;
    const outerHi = (i: number) => rel(i) === 0;

    return createPortal(
        <div className="fixed inset-0 z-[950] flex items-center justify-center bg-black/85 backdrop-blur-md">
            <button
                onClick={onClose}
                className="absolute top-5 right-5 p-2.5 text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors z-10"
            >
                <X size={22} />
            </button>

            <button
                onClick={onOpenDashboard}
                className="absolute top-5 left-5 px-4 py-2.5 flex items-center gap-2 text-sm text-gray-300 hover:text-white rounded-full hover:bg-white/10 transition-colors z-10 border border-white/10"
            >
                <BarChart3 size={16} />
                Archive
            </button>

            <div className="relative flex flex-col items-center gap-5">
                {/* Pointer — same triangle as onboarding */}
                <div className="w-0 h-0 border-l-[16px] border-l-transparent border-r-[16px] border-r-transparent border-t-[24px] border-t-accent-primary drop-shadow-lg z-10 -mb-2 mix-blend-screen" />

                {/* Wheel — 3-ring chord-wheel look, drag-to-spin */}
                <div
                    className="relative transition-transform duration-500 ease-out cursor-grab active:cursor-grabbing select-none touch-none"
                    style={{
                        transform: expanded ? 'scale(1)' : 'scale(0.25)',
                        width: 'min(72vmin, 520px)',
                        height: 'min(72vmin, 520px)',
                    }}
                    onMouseDown={handleStart}
                    onMouseMove={handleMove}
                    onMouseUp={handleEnd}
                    onMouseLeave={handleEnd}
                    onTouchStart={handleStart}
                    onTouchMove={handleMove}
                    onTouchEnd={handleEnd}
                >
                    <svg
                        viewBox="0 0 100 100"
                        className="w-full h-full drop-shadow-[0_8px_40px_rgba(0,0,0,0.6)]"
                        style={{
                            transform: `rotate(${rotation}deg)`,
                            transition: landed && !isDragging ? 'transform 0.35s ease-out' : 'none',
                        }}
                    >
                        {/* Outer dim ring */}
                        {KEYS.map((_, i) => (
                            <path
                                key={`o${i}`}
                                d={wedgePath(i * 30, 7.5, 44, 49)}
                                fill={sliceColors[i]}
                                fillOpacity={outerHi(i) ? 0.9 : 0.15}
                                stroke="rgba(0,0,0,0.5)"
                                strokeWidth="0.5"
                            />
                        ))}
                        {/* Middle minor ring — two half-wedges per slot */}
                        {KEYS.map((_, i) => (
                            <g key={`m${i}`}>
                                <path
                                    d={wedgePath(i * 30 - 15, 7.5, 31, 43)}
                                    fill={sliceColors[i]}
                                    fillOpacity={midAHi(i) ? 0.9 : 0.15}
                                    stroke="rgba(0,0,0,0.5)"
                                    strokeWidth="0.5"
                                />
                                <path
                                    d={wedgePath(i * 30, 7.5, 31, 43)}
                                    fill={sliceColors[i]}
                                    fillOpacity={midBHi(i) ? 0.9 : 0.15}
                                    stroke="rgba(0,0,0,0.5)"
                                    strokeWidth="0.5"
                                />
                            </g>
                        ))}
                        {/* Inner major ring */}
                        {KEYS.map((_, i) => (
                            <path
                                key={`i${i}`}
                                d={wedgePath(i * 30, 15, 14, 30)}
                                fill={sliceColors[i]}
                                fillOpacity={innerHi(i) ? 0.9 : 0.15}
                                stroke="rgba(0,0,0,0.5)"
                                strokeWidth="0.5"
                            />
                        ))}
                        {/* Center disc */}
                        <circle cx="50" cy="50" r="12" fill="rgba(20,20,30,0.97)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
                    </svg>

                    {/* Stationary hub — shows passing challenge, replaces onboarding's key letter */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[20%] h-[20%] rounded-full flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-white font-bold leading-none text-[clamp(11px,2.6vmin,18px)] tracking-tight">
                            {topSeg.label}
                        </span>
                        <span className="text-gray-400 uppercase tracking-wider text-[clamp(6px,1.2vmin,9px)] mt-0.5">
                            {topSeg.sublabel}
                        </span>
                    </div>
                </div>

                {/* CTA / status */}
                <div className="h-16 flex flex-col items-center gap-1.5">
                    {landed ? (
                        <div className="text-2xl font-bold text-white animate-in fade-in zoom-in-95">
                            {topSeg.label} · {topSeg.sublabel}
                        </div>
                    ) : hasSpun ? (
                        <div className="text-sm text-gray-400 font-medium">Spinning…</div>
                    ) : (
                        <>
                            <button
                                onClick={autoSpin}
                                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-accent-primary to-purple-600 text-white font-bold text-sm hover:opacity-90 active:scale-95 transition-transform shadow-lg"
                            >
                                SPIN
                            </button>
                            <p className="text-[11px] text-gray-500">— or grab the wheel and throw it —</p>
                        </>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};
