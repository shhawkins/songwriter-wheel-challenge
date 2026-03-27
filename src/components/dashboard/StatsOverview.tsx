import React from 'react';
import { Flame, Gauge, Award, Target } from 'lucide-react';
import { nextAchievement } from '../../lib/achievements';
import type { WritingProfile } from '../../types/writing.types';

interface StatsOverviewProps {
    profile: WritingProfile | null;
}

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string; accent?: string }> = ({
    icon, label, value, sub, accent = 'text-accent-primary',
}) => (
    <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5">
        <div className={`shrink-0 ${accent}`}>{icon}</div>
        <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-gray-400">{label}</div>
            <div className="text-base font-bold text-white tabular-nums leading-tight">{value}</div>
            {sub && <div className="text-[10px] text-gray-500">{sub}</div>}
        </div>
    </div>
);

export const StatsOverview: React.FC<StatsOverviewProps> = ({ profile }) => {
    const next = profile ? nextAchievement(profile) : null;
    const progress = next && profile
        ? Math.min(100, Math.round((profile.total_sessions / next.threshold) * 100))
        : 100;

    return (
        <div className="w-full grid grid-cols-2 gap-2">
            <Stat
                icon={<Flame size={18} />}
                label="Streak"
                value={profile?.streak_current ?? 0}
                sub={`best ${profile?.streak_best ?? 0}`}
                accent="text-orange-400"
            />
            <Stat
                icon={<Gauge size={18} />}
                label="Avg WPM"
                value={Math.round(profile?.avg_wpm ?? 0)}
                sub={`max ${Math.round(profile?.max_wpm ?? 0)}`}
                accent="text-sky-400"
            />
            <Stat
                icon={<Award size={18} />}
                label="Sessions"
                value={profile?.total_sessions ?? 0}
                accent="text-emerald-400"
            />
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-gray-400 mb-1">
                    <Target size={12} className="text-purple-400" />
                    Next unlock
                </div>
                {next ? (
                    <>
                        <div className="text-[11px] font-bold text-white truncate">{next.title}</div>
                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mt-1">
                            <div
                                className="h-full bg-gradient-to-r from-purple-500 to-accent-primary rounded-full transition-all"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                        <div className="text-[9px] text-gray-500 mt-0.5">
                            {profile?.total_sessions ?? 0} of {next.threshold} sessions
                        </div>
                    </>
                ) : (
                    <div className="text-[11px] text-emerald-400 font-bold">All unlocked ✓</div>
                )}
            </div>
        </div>
    );
};
