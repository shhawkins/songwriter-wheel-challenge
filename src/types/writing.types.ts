import type { Chord } from '../utils/musicTheory';

export type ChallengeTier = 'one' | 'five' | 'ten' | 'mystery';

export interface WritingChallenge {
    tier: ChallengeTier;
    prompt: string;
    durationSeconds: number;
    targetWords: number;
    /** For mystery chord prompts — the chord to play sustained while writing */
    chord?: Chord;
}

/** A single token in the typewriter stream. Struck tokens are crossed out. */
export interface TypedToken {
    text: string;
    struck: boolean;
}

export interface WritingSession {
    id: string;
    user_id: string;
    prompt: string;
    duration_seconds: number;
    content: string; // serialized tokens w/ strike markers
    word_count: number;
    wpm: number;
    is_journal: boolean;
    is_pinned: boolean;
    created_at: string;
}

export interface WritingProfile {
    id: string;
    streak_current: number;
    streak_best: number;
    total_sessions: number;
    avg_wpm: number;
    max_wpm: number;
    last_session_date: string | null;
    created_at: string;
}

export interface Achievement {
    id: string;
    user_id: string;
    achievement_key: string;
    unlocked_at: string;
}

export interface AchievementDef {
    key: string;
    title: string;
    description: string;
    /** How many total sessions unlock this */
    threshold: number;
    reward: string;
}

export type WritingPhase =
    | 'idle'
    | 'spinning'
    | 'countdown'
    | 'writing'
    | 'results';
