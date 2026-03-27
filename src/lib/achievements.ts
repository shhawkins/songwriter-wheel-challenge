import type { AchievementDef, WritingProfile } from '../types/writing.types';

export const ACHIEVEMENTS: AchievementDef[] = [
    {
        key: 'first_session',
        title: 'Ink on the Page',
        description: 'Completed your first writing challenge.',
        threshold: 1,
        reward: 'Dark/Light mode toggle',
    },
    {
        key: 'three_sessions',
        title: 'Warming Up',
        description: 'Completed 3 writing challenges.',
        threshold: 3,
        reward: 'Rhodes piano instrument',
    },
    {
        key: 'ten_sessions',
        title: 'In The Pocket',
        description: 'Completed 10 writing challenges.',
        threshold: 10,
        reward: 'Dreamscape effects patch',
    },
    {
        key: 'twenty_sessions',
        title: 'Reliable Narrator',
        description: 'Completed 20 writing challenges.',
        threshold: 20,
        reward: 'Custom wheel color scheme',
    },
];

/**
 * Given a profile, return the achievement keys that should be unlocked
 * but are NOT in the provided unlocked set.
 */
export function computeNewUnlocks(
    profile: Pick<WritingProfile, 'total_sessions'>,
    alreadyUnlocked: Set<string>
): AchievementDef[] {
    return ACHIEVEMENTS.filter(
        a => profile.total_sessions >= a.threshold && !alreadyUnlocked.has(a.key)
    );
}

/** Next achievement the user hasn't hit yet, for progress display */
export function nextAchievement(profile: Pick<WritingProfile, 'total_sessions'>): AchievementDef | null {
    return ACHIEVEMENTS.find(a => profile.total_sessions < a.threshold) ?? null;
}
