import React, { useMemo } from 'react';
import { clsx } from 'clsx';
import { getWheelColors } from '../../utils/musicTheory';

interface MiniChallengeWheelProps {
    onClick: () => void;
    className?: string;
    size?: number;
    wiggle?: boolean;
    /** Inline style for positioning (e.g. dynamic `bottom`) */
    style?: React.CSSProperties;
}

const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const;

const segPath = (i: number, r1: number, r2: number, halfDeg: number, offsetDeg = 0) => {
    const c = i * 30 + offsetDeg;
    const sa = ((c - halfDeg - 90) * Math.PI) / 180;
    const ea = ((c + halfDeg - 90) * Math.PI) / 180;
    return `M ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)} L ${50 + r2 * Math.cos(sa)} ${50 + r2 * Math.sin(sa)} A ${r2} ${r2} 0 0 1 ${50 + r2 * Math.cos(ea)} ${50 + r2 * Math.sin(ea)} L ${50 + r1 * Math.cos(ea)} ${50 + r1 * Math.sin(ea)} A ${r1} ${r1} 0 0 0 ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)}`;
};

/**
 * Small decorative chord-wheel button that launches the Writing Challenge.
 * Visually matches the 3-ring mini-wheel from the onboarding Welcome modal
 * (rainbow slice colors from getWheelColors). Intermittently wiggles & shimmers
 * to entice the user.
 */
export const MiniChallengeWheel: React.FC<MiniChallengeWheelProps> = ({
    onClick,
    className,
    size = 44,
    wiggle = true,
    style,
}) => {
    const sliceColors = useMemo(() => {
        const theme = getWheelColors();
        return KEYS.map(k => theme[k]);
    }, []);

    // Match onboarding highlight pattern (topIndex=0): a bright tonic wedge
    // with neighbours lit in the inner/middle rings, rest dimmed.
    const innerHi = (i: number) => i === 0 || i === 1 || i === 11;
    const midHi = (i: number) => i === 0 || i === 1;
    const outerHi = (i: number) => i === 0;

    return (
        <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            onTouchEnd={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}
            title="Writing Challenge"
            aria-label="Writing Challenge"
            style={{ width: size, height: size, touchAction: 'auto', pointerEvents: 'auto', ...style }}
            className={clsx(
                'flex items-center justify-center rounded-full',
                'bg-bg-secondary/90 hover:bg-bg-tertiary backdrop-blur-sm',
                'shadow-lg border border-border-subtle',
                'hover:brightness-110 active:brightness-90',
                className
            )}
        >
            {/* Inner wrapper isolates wiggle/shimmer transforms from the positioned button */}
            <span
                className={clsx(
                    'relative block w-full h-full rounded-full overflow-hidden',
                    wiggle && 'animate-wheel-wiggle'
                )}
            >
                <svg viewBox="0 0 100 100" className="absolute inset-0 m-auto w-[88%] h-[88%] drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
                    {/* Outer dim ring */}
                    {KEYS.map((_, i) => (
                        <path
                            key={`o${i}`}
                            d={segPath(i, 44, 49, 7.5)}
                            fill={sliceColors[i]}
                            fillOpacity={outerHi(i) ? 0.9 : 0.15}
                            stroke="rgba(0,0,0,0.5)"
                            strokeWidth="0.5"
                        />
                    ))}
                    {/* Middle minor ring (two half-segments per key, like onboarding) */}
                    {KEYS.map((_, i) => (
                        <g key={`m${i}`}>
                            <path
                                d={segPath(i, 31, 43, 7.5, -15)}
                                fill={sliceColors[i]}
                                fillOpacity={midHi(i) ? 0.9 : 0.15}
                                stroke="rgba(0,0,0,0.5)"
                                strokeWidth="0.5"
                            />
                            <path
                                d={segPath(i, 31, 43, 7.5)}
                                fill={sliceColors[i]}
                                fillOpacity={i === 0 ? 0.9 : 0.15}
                                stroke="rgba(0,0,0,0.5)"
                                strokeWidth="0.5"
                            />
                        </g>
                    ))}
                    {/* Inner major ring */}
                    {KEYS.map((_, i) => (
                        <path
                            key={`i${i}`}
                            d={segPath(i, 14, 30, 15)}
                            fill={sliceColors[i]}
                            fillOpacity={innerHi(i) ? 0.9 : 0.15}
                            stroke="rgba(0,0,0,0.5)"
                            strokeWidth="0.5"
                        />
                    ))}
                    <circle cx="50" cy="50" r="12" fill="rgba(20,20,30,0.95)" stroke="rgba(255,255,255,0.1)" strokeWidth="0.8" />
                    <text
                        x="50"
                        y="52"
                        fontSize="11"
                        fontWeight="bold"
                        fill="white"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="select-none pointer-events-none"
                    >
                        ✎
                    </text>
                </svg>
                {/* Shimmer sweep */}
                {wiggle && (
                    <span className="absolute animate-wheel-shimmer bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
                )}
            </span>
        </button>
    );
};
