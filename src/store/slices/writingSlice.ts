import type { StateCreator } from 'zustand';
import type {
    WritingChallenge,
    WritingPhase,
    WritingProfile,
    WritingSession,
    AchievementDef,
    TypedToken,
} from '../../types/writing.types';
import { supabase } from '../../lib/supabase';
import { computeNewUnlocks } from '../../lib/achievements';

export interface WritingState {
    // Flow
    writingPhase: WritingPhase;
    activeChallenge: WritingChallenge | null;
    writingDashboardVisible: boolean;

    // Timer
    writingStartTime: number | null;
    writingElapsedMs: number;

    // Editor buffer
    tokens: TypedToken[];

    // Cloud
    writingProfile: WritingProfile | null;
    writingSessions: WritingSession[];
    unlockedAchievements: Set<string>;
    isLoadingWriting: boolean;

    // Unlock celebration
    pendingUnlock: AchievementDef | null;
}

export interface WritingActions {
    setWritingPhase: (phase: WritingPhase) => void;
    startChallenge: (challenge: WritingChallenge) => void;
    tickWritingTimer: (elapsedMs: number) => void;
    appendToken: (text: string) => void;
    strikeLastToken: () => void;
    resetWritingBuffer: () => void;
    abandonChallenge: () => void;
    toggleWritingDashboard: (force?: boolean) => void;
    dismissUnlock: () => void;

    // Cloud
    loadWritingProfile: () => Promise<void>;
    loadWritingSessions: () => Promise<void>;
    saveSession: (opts: { isJournal: boolean }) => Promise<WritingSession | null>;
    discardSession: () => void;
    deleteSession: (id: string) => Promise<void>;
    toggleSessionJournal: (id: string, isJournal: boolean) => Promise<void>;
    toggleSessionPin: (id: string, isPinned: boolean) => Promise<void>;
}

export type WritingSlice = WritingState & WritingActions;

/** Serialize tokens to a plain-text string with ~~strike~~ markers preserved */
function serializeTokens(tokens: TypedToken[]): string {
    return tokens
        .map(t => (t.struck ? `~~${t.text}~~` : t.text))
        .join(' ');
}

/** Count non-struck, non-empty tokens */
function countWords(tokens: TypedToken[]): number {
    return tokens.filter(t => !t.struck && t.text.trim().length > 0).length;
}

function sameLocalDay(a: Date, b: Date): boolean {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

function isYesterday(prev: Date, now: Date): boolean {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return sameLocalDay(prev, y);
}

export const createWritingSlice: StateCreator<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    any,
    [['zustand/persist', unknown]],
    [],
    WritingSlice
> = (set, get) => ({
    writingPhase: 'idle',
    activeChallenge: null,
    writingDashboardVisible: false,
    writingStartTime: null,
    writingElapsedMs: 0,
    tokens: [],
    writingProfile: null,
    writingSessions: [],
    unlockedAchievements: new Set<string>(),
    isLoadingWriting: false,
    pendingUnlock: null,

    setWritingPhase: (phase) => set({ writingPhase: phase }),

    startChallenge: (challenge) => set({
        activeChallenge: challenge,
        writingPhase: 'countdown',
        writingStartTime: null,
        writingElapsedMs: 0,
        tokens: [],
    }),

    tickWritingTimer: (elapsedMs) => set({ writingElapsedMs: elapsedMs }),

    appendToken: (text) => set((state: WritingState) => ({
        tokens: [...state.tokens, { text, struck: false }],
    })),

    strikeLastToken: () => set((state: WritingState) => {
        // Find the last non-struck token and mark it struck
        const idx = [...state.tokens]
            .map((t, i) => ({ t, i }))
            .reverse()
            .find(({ t }) => !t.struck)?.i;
        if (idx === undefined) return {};
        const next = [...state.tokens];
        next[idx] = { ...next[idx], struck: true };
        return { tokens: next };
    }),

    resetWritingBuffer: () => set({
        tokens: [],
        writingStartTime: null,
        writingElapsedMs: 0,
    }),

    abandonChallenge: () => set({
        writingPhase: 'idle',
        activeChallenge: null,
        tokens: [],
        writingStartTime: null,
        writingElapsedMs: 0,
    }),

    toggleWritingDashboard: (force) => set((state: WritingState) => ({
        writingDashboardVisible: force !== undefined ? force : !state.writingDashboardVisible,
    })),

    dismissUnlock: () => set({ pendingUnlock: null }),

    // ───────────────────────────────────────────────────────────
    // Cloud
    // ───────────────────────────────────────────────────────────

    loadWritingProfile: async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        set({ isLoadingWriting: true });

        // Ensure a profile row exists (handles users created before trigger existed)
        let { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

        if (!profile) {
            const { data: inserted } = await supabase
                .from('profiles')
                .insert({ id: user.id })
                .select()
                .single();
            profile = inserted;
        }

        const { data: achievements } = await supabase
            .from('achievements')
            .select('achievement_key')
            .eq('user_id', user.id);

        set({
            writingProfile: profile,
            unlockedAchievements: new Set((achievements || []).map(a => a.achievement_key)),
            isLoadingWriting: false,
        });
    },

    loadWritingSessions: async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
            .from('writing_sessions')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('[writing] loadWritingSessions', error);
            return;
        }
        set({ writingSessions: data || [] });
    },

    saveSession: async ({ isJournal }) => {
        const state = get() as WritingState;
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !state.activeChallenge) return null;

        const wordCount = countWords(state.tokens);
        const elapsedMinutes = Math.max(state.writingElapsedMs / 60000, 1 / 60);
        const wpm = Number((wordCount / elapsedMinutes).toFixed(1));

        const { data: session, error } = await supabase
            .from('writing_sessions')
            .insert({
                user_id: user.id,
                prompt: state.activeChallenge.prompt,
                duration_seconds: state.activeChallenge.durationSeconds,
                content: serializeTokens(state.tokens),
                word_count: wordCount,
                wpm,
                is_journal: isJournal,
            })
            .select()
            .single();

        if (error) {
            console.error('[writing] saveSession', error);
            return null;
        }

        // Update profile stats
        const prev = state.writingProfile;
        const now = new Date();
        const total = (prev?.total_sessions ?? 0) + 1;
        const avgWpm =
            prev && prev.total_sessions > 0
                ? Number(((prev.avg_wpm * prev.total_sessions + wpm) / total).toFixed(2))
                : wpm;
        const maxWpm = Math.max(prev?.max_wpm ?? 0, wpm);

        let streak = prev?.streak_current ?? 0;
        if (prev?.last_session_date) {
            const last = new Date(`${prev.last_session_date}T00:00:00`);
            if (sameLocalDay(last, now)) {
                // same day — no change
            } else if (isYesterday(last, now)) {
                streak += 1;
            } else {
                streak = 1;
            }
        } else {
            streak = 1;
        }
        const bestStreak = Math.max(prev?.streak_best ?? 0, streak);

        // Local date as YYYY-MM-DD
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        const { data: updatedProfile } = await supabase
            .from('profiles')
            .update({
                total_sessions: total,
                avg_wpm: avgWpm,
                max_wpm: maxWpm,
                streak_current: streak,
                streak_best: bestStreak,
                last_session_date: today,
            })
            .eq('id', user.id)
            .select()
            .single();

        // Check for new unlocks
        const unlocked = state.unlockedAchievements;
        const newUnlocks = computeNewUnlocks(
            { total_sessions: total },
            unlocked
        );

        let pendingUnlock: AchievementDef | null = null;
        if (newUnlocks.length > 0) {
            // Insert all new unlocks; display the highest-threshold one
            await supabase.from('achievements').insert(
                newUnlocks.map(a => ({ user_id: user.id, achievement_key: a.key }))
            );
            newUnlocks.forEach(a => unlocked.add(a.key));
            pendingUnlock = newUnlocks[newUnlocks.length - 1];
        }

        set({
            writingSessions: [session, ...state.writingSessions],
            writingProfile: updatedProfile ?? {
                ...(prev as WritingProfile),
                total_sessions: total,
                avg_wpm: avgWpm,
                max_wpm: maxWpm,
                streak_current: streak,
                streak_best: bestStreak,
                last_session_date: today,
            },
            unlockedAchievements: new Set(unlocked),
            pendingUnlock,
        });

        return session;
    },

    discardSession: () => set({
        writingPhase: 'idle',
        activeChallenge: null,
        tokens: [],
        writingStartTime: null,
        writingElapsedMs: 0,
    }),

    deleteSession: async (id) => {
        const { error } = await supabase.from('writing_sessions').delete().eq('id', id);
        if (error) {
            console.error('[writing] deleteSession', error);
            return;
        }
        set((state: WritingState) => ({
            writingSessions: state.writingSessions.filter(s => s.id !== id),
        }));
    },

    toggleSessionJournal: async (id, isJournal) => {
        const { error } = await supabase
            .from('writing_sessions')
            .update({ is_journal: isJournal })
            .eq('id', id);
        if (error) {
            console.error('[writing] toggleSessionJournal', error);
            return;
        }
        set((state: WritingState) => ({
            writingSessions: state.writingSessions.map(s =>
                s.id === id ? { ...s, is_journal: isJournal } : s
            ),
        }));
    },

    toggleSessionPin: async (id, isPinned) => {
        const state = get() as WritingState;
        // Enforce max 3 pins client-side
        if (isPinned) {
            const currentPins = state.writingSessions.filter(s => s.is_pinned).length;
            if (currentPins >= 3) return;
        }
        const { error } = await supabase
            .from('writing_sessions')
            .update({ is_pinned: isPinned })
            .eq('id', id);
        if (error) {
            console.error('[writing] toggleSessionPin', error);
            return;
        }
        set({
            writingSessions: state.writingSessions.map(s =>
                s.id === id ? { ...s, is_pinned: isPinned } : s
            ),
        });
    },
});
