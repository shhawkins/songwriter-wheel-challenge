import React, { useEffect, useState, useCallback, useRef } from 'react';
import { X, Hand, ListMusic, Map, Download, HelpCircle } from 'lucide-react';
import { getWheelColors } from '../utils/musicTheory';

const ONBOARDING_STORAGE_KEY = 'chordwheel_onboarding_seen';

interface OnboardingTooltipProps {
    onDismiss?: () => void;
    onOpenHelp?: () => void;
}

export const OnboardingTooltip: React.FC<OnboardingTooltipProps> = ({ onDismiss, onOpenHelp }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isAnimatingOut, setIsAnimatingOut] = useState(false);

    // Mini wheel state
    const [rotation, setRotation] = useState(0);
    const [velocity, setVelocity] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [lastTimestamp, setLastTimestamp] = useState(0);
    const lastAngle = useRef(0);
    const requestRef = useRef<number | null>(null);

    const keys = ['C', 'G', 'D', 'A', 'E', 'B', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
    const wheelTheme = getWheelColors();
    const sliceColors = keys.map(k => wheelTheme[k as keyof typeof wheelTheme]);
    const normalizedRotation = ((rotation % 360) + 360) % 360;
    const topIndex = (12 - (Math.round(normalizedRotation / 30) % 12)) % 12;

    const animate = useCallback(function animationLoop() {
        if (!isDragging && Math.abs(velocity) > 0.1) {
            setRotation(prev => prev + velocity);
            setVelocity(v => v * 0.98);
            requestRef.current = requestAnimationFrame(animationLoop);
        } else if (!isDragging && Math.abs(velocity) <= 0.1) {
            setVelocity(0);
        }
    }, [isDragging, velocity]);

    useEffect(() => {
        requestRef.current = requestAnimationFrame(animate);
        return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
    }, [isDragging, velocity, animate]);

    const handleWheelStart = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDragging(true);
        setVelocity(0);
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const clientX = 'touches' in e ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
        const clientY = 'touches' in e ? (e as React.TouchEvent).touches[0].clientY : (e as React.MouseEvent).clientY;
        lastAngle.current = Math.atan2(clientY - centerY, clientX - centerX) * 180 / Math.PI;
        setLastTimestamp(Date.now());
    };

    const handleWheelMove = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDragging) return;
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const clientX = 'touches' in e ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
        const clientY = 'touches' in e ? (e as React.TouchEvent).touches[0].clientY : (e as React.MouseEvent).clientY;
        const currentAngle = Math.atan2(clientY - centerY, clientX - centerX) * 180 / Math.PI;
        let delta = currentAngle - lastAngle.current;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        setRotation(prev => prev + delta);
        const now = Date.now();
        const timeDelta = now - lastTimestamp;
        if (timeDelta > 0 && Math.abs(delta) > 0.1) {
            setVelocity(delta * (16.67 / timeDelta));
        }
        lastAngle.current = currentAngle;
        setLastTimestamp(now);
    };

    const handleWheelEnd = () => setIsDragging(false);

    useEffect(() => {
        const hasSeenOnboarding = localStorage.getItem(ONBOARDING_STORAGE_KEY);
        if (!hasSeenOnboarding) {
            const timer = setTimeout(() => setIsVisible(true), 800);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleDismiss = () => {
        setIsAnimatingOut(true);
        localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
        setTimeout(() => {
            setIsVisible(false);
            onDismiss?.();
        }, 300);
    };

    if (!isVisible) return null;

    return (
        <div
            className={`fixed inset-0 z-[900] flex items-center justify-center p-4 transition-all duration-300 ${isAnimatingOut ? 'opacity-0' : 'opacity-100'}`}
            style={{
                paddingTop: 'max(16px, env(safe-area-inset-top))',
                paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
                paddingLeft: 'max(16px, env(safe-area-inset-left))',
                paddingRight: 'max(16px, env(safe-area-inset-right))',
            }}
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-md cursor-pointer"
                onClick={handleDismiss}
            />

            {/* Modal */}
            <div
                className={`relative max-w-md w-full max-h-[85vh] flex flex-col bg-gradient-to-b from-[#1e1e2a] to-[#151520] border border-white/10 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 ${isAnimatingOut ? 'scale-95 opacity-0' : 'scale-100 opacity-100'}`}
            >
                {/* Decorative gradient glow */}
                <div className="absolute -top-20 -left-20 w-40 h-40 bg-accent-primary/30 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

                {/* Header with mini wheel */}
                <div className="relative shrink-0 px-6 pt-5 pb-3 flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        {/* Interactive mini wheel */}
                        <div className="relative flex flex-col items-center shrink-0">
                            <div
                                className="w-24 h-24 relative cursor-grab active:cursor-grabbing select-none touch-none"
                                onMouseDown={handleWheelStart}
                                onMouseMove={handleWheelMove}
                                onMouseUp={handleWheelEnd}
                                onMouseLeave={handleWheelEnd}
                                onTouchStart={handleWheelStart}
                                onTouchMove={handleWheelMove}
                                onTouchEnd={handleWheelEnd}
                                style={{ transform: `rotate(${rotation}deg)` }}
                            >
                                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_16px_rgba(0,0,0,0.4)]">
                                    {/* Outer dim ring */}
                                    {[...Array(12)].map((_, i) => {
                                        const majorCenter = i * 30;
                                        const relI = (i - topIndex + 12) % 12;
                                        const sa = (majorCenter - 7.5 - 90) * Math.PI / 180;
                                        const ea = (majorCenter + 7.5 - 90) * Math.PI / 180;
                                        const r1 = 44, r2 = 49;
                                        const isHi = relI === 0;
                                        return <path key={`o${i}`} d={`M ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)} L ${50 + r2 * Math.cos(sa)} ${50 + r2 * Math.sin(sa)} A ${r2} ${r2} 0 0 1 ${50 + r2 * Math.cos(ea)} ${50 + r2 * Math.sin(ea)} L ${50 + r1 * Math.cos(ea)} ${50 + r1 * Math.sin(ea)} A ${r1} ${r1} 0 0 0 ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)}`} fill={sliceColors[i]} fillOpacity={isHi ? 0.9 : 0.15} stroke="rgba(0,0,0,0.5)" strokeWidth="0.5" />;
                                    })}
                                    {/* Middle minor ring */}
                                    {[...Array(12)].map((_, i) => {
                                        const majorCenter = i * 30;
                                        const relI = (i - topIndex + 12) % 12;
                                        const r1 = 31, r2 = 43;
                                        const color = sliceColors[i];
                                        const iiSa = (majorCenter - 22.5 - 90) * Math.PI / 180;
                                        const iiEa = (majorCenter - 7.5 - 90) * Math.PI / 180;
                                        const iiiSa = (majorCenter - 7.5 - 90) * Math.PI / 180;
                                        const iiiEa = (majorCenter + 7.5 - 90) * Math.PI / 180;
                                        const iiHi = relI === 0 || relI === 1;
                                        const iiiHi = relI === 0;
                                        const makePath = (sa: number, ea: number) =>
                                            `M ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)} L ${50 + r2 * Math.cos(sa)} ${50 + r2 * Math.sin(sa)} A ${r2} ${r2} 0 0 1 ${50 + r2 * Math.cos(ea)} ${50 + r2 * Math.sin(ea)} L ${50 + r1 * Math.cos(ea)} ${50 + r1 * Math.sin(ea)} A ${r1} ${r1} 0 0 0 ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)}`;
                                        return <g key={`m${i}`}>
                                            <path d={makePath(iiSa, iiEa)} fill={color} fillOpacity={iiHi ? 0.9 : 0.15} stroke="rgba(0,0,0,0.5)" strokeWidth="0.5" />
                                            <path d={makePath(iiiSa, iiiEa)} fill={color} fillOpacity={iiiHi ? 0.9 : 0.15} stroke="rgba(0,0,0,0.5)" strokeWidth="0.5" />
                                        </g>;
                                    })}
                                    {/* Inner major ring */}
                                    {[...Array(12)].map((_, i) => {
                                        const angle = i * 30;
                                        const relI = (i - topIndex + 12) % 12;
                                        const sa = (angle - 15 - 90) * Math.PI / 180;
                                        const ea = (angle + 15 - 90) * Math.PI / 180;
                                        const r1 = 14, r2 = 30;
                                        const isHi = relI === 0 || relI === 1 || relI === 11;
                                        return <path key={`i${i}`} d={`M ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)} L ${50 + r2 * Math.cos(sa)} ${50 + r2 * Math.sin(sa)} A ${r2} ${r2} 0 0 1 ${50 + r2 * Math.cos(ea)} ${50 + r2 * Math.sin(ea)} L ${50 + r1 * Math.cos(ea)} ${50 + r1 * Math.sin(ea)} A ${r1} ${r1} 0 0 0 ${50 + r1 * Math.cos(sa)} ${50 + r1 * Math.sin(sa)}`} fill={sliceColors[i]} fillOpacity={isHi ? 0.9 : 0.15} stroke="rgba(0,0,0,0.5)" strokeWidth="0.5" />;
                                    })}
                                    <circle cx="50" cy="50" r="12" fill="rgba(20, 20, 30, 0.95)" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="0.8" />
                                    <text x="50" y="52" fill="white" fontSize="9" fontWeight="bold" textAnchor="middle" dominantBaseline="middle" className="select-none pointer-events-none">{keys[topIndex]}</text>
                                </svg>
                                <div className="absolute top-0 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-accent-primary z-10 left-1/2 -translate-x-1/2 -mt-0.5 drop-shadow-md mix-blend-screen" />
                            </div>
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white">Welcome!</h2>
                            <p className="text-xs text-gray-400">Quick start guide</p>
                            <p className="text-[10px] text-gray-500 mt-1">← spin the wheel to explore!</p>
                        </div>
                    </div>
                    <button
                        onClick={handleDismiss}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="relative flex-1 overflow-y-auto px-6 py-4 space-y-3.5 border-t border-white/5">
                    {/* Tap any chord */}
                    <div className="flex items-start gap-4 group">
                        <div className="shrink-0 w-10 h-10 rounded-xl bg-accent-primary/10 border border-accent-primary/20 flex items-center justify-center group-hover:bg-accent-primary/20 transition-colors">
                            <Hand size={18} className="text-accent-primary" />
                        </div>
                        <div className="pt-0.5">
                            <h3 className="text-sm font-semibold text-white mb-1">Tap any chord</h3>
                            <p className="text-xs text-gray-400 leading-relaxed">
                                Tap a chord on the wheel to hear it and see voicings, or <strong className="text-gray-300">double-tap</strong> to add it to your timeline.
                            </p>
                        </div>
                    </div>

                    {/* Add to timeline */}
                    <div className="flex items-start gap-4 group">
                        <div className="shrink-0 w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                            <ListMusic size={18} className="text-emerald-400" />
                        </div>
                        <div className="pt-0.5">
                            <h3 className="text-sm font-semibold text-white mb-1">Build your timeline</h3>
                            <p className="text-xs text-gray-400 leading-relaxed">
                                <strong className="text-gray-300">Drag any chord badge</strong> onto the timeline, <strong className="text-gray-300">double-tap</strong> to place it, or use the <strong className="text-emerald-400">+ Add</strong> button in the voicing picker.
                            </p>
                        </div>
                    </div>

                    {/* Arrange */}
                    <div className="flex items-start gap-4 group">
                        <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
                            <Map size={18} className="text-amber-400" />
                        </div>
                        <div className="pt-0.5">
                            <h3 className="text-sm font-semibold text-white mb-1">Arrange your song</h3>
                            <p className="text-xs text-gray-400 leading-relaxed">
                                Open the <strong className="text-gray-300">Song Map</strong> to see your full arrangement, reorder sections, and play back your progression.
                            </p>
                        </div>
                    </div>

                    {/* Export */}
                    <div className="flex items-start gap-4 group">
                        <div className="shrink-0 w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center group-hover:bg-sky-500/20 transition-colors">
                            <Download size={18} className="text-sky-400" />
                        </div>
                        <div className="pt-0.5">
                            <h3 className="text-sm font-semibold text-white mb-1">Export your song</h3>
                            <p className="text-xs text-gray-400 leading-relaxed">
                                <strong className="text-gray-300">Tap the export icon</strong> in the header to download a printable PDF with chords, guitar diagrams, and lyrics. <strong className="text-gray-300">Or export MIDI and audio files for your DAW.</strong>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="relative shrink-0 px-6 pb-6 pt-4 flex flex-col gap-2">
                    <button
                        onClick={handleDismiss}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-accent-primary to-purple-600 text-white font-semibold text-sm hover:opacity-90 transition-opacity shadow-lg shadow-accent-primary/25 active:scale-[0.98]"
                    >
                        Got it, let's go!
                    </button>
                    {onOpenHelp && (
                        <button
                            onClick={() => { handleDismiss(); onOpenHelp(); }}
                            className="w-full py-2 px-4 rounded-xl text-gray-400 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-white/5 transition-colors"
                        >
                            <HelpCircle size={14} />
                            Explore the full guide
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OnboardingTooltip;
