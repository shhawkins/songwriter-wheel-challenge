import type { ChallengeTier, WritingChallenge } from '../types/writing.types';
import { getRandomChord } from '../utils/musicTheory';

/** 1-minute — single evocative word, free association */
const ONE_MINUTE_PROMPTS: string[] = [
    'AIRPLANE',
    'HAMMOCK',
    'STATIC',
    'MATCHBOOK',
    'FLOORBOARDS',
    'VELVET',
    'HEADLIGHTS',
    'SALTWATER',
    'CORRIDOR',
    'NEON',
];

/** 5-minute — short directive prompts */
const FIVE_MINUTE_PROMPTS: string[] = [
    'Write about your top 3 favorite scents and where they take you.',
    "You're standing in a kitchen that isn't yours. Something is burning. You don't move. What goes through your mind?",
    'Describe a room using only sounds. Never mention what anything looks like.',
    "There's a message on your answering machine that's been sitting there for three years. You haven't deleted it. Why?",
    'Write about the last thing you lost that you actually miss.',
    'You pass a stranger on the street who reminds you of someone. Follow the thread.',
    'Describe a party from the point of view of the wallpaper.',
    'What would you tell your 14-year-old self in exactly one minute, no more?',
    'A song starts playing in a bar and the whole room goes quiet. What song?',
    'Write about a door you never opened.',
];

/** 10-minute — full song lyric challenges with constraints */
const TEN_MINUTE_PROMPTS: string[] = [
    'Write a 4-minute, uptempo song with a bridge about falsely predicting the apocalypse.',
    "Write a waltz-time ballad sung by someone who's just moved out and left the keys on the counter.",
    'Write a call-and-response chorus about a ghost who refuses to leave a diner.',
    'Write a song in second person where "you" is actually your past self, and it has to end on a question.',
    "Write a driving road-trip anthem where the car never actually starts. Two verses, a chorus, a bridge.",
    'Write lyrics to an unreleased B-side from a fictional 1973 glam rock band. Include one made-up word in the hook.',
    'Write a lullaby for an insomniac. The chorus must contradict the verses.',
    "Write a slow burn about watching ice melt — but it's actually about letting go. No water metaphors in the bridge.",
    'Write an upbeat track about procrastination that keeps promising the next verse will be better.',
    'Write a country-ish story song about two people splitting a check and nothing else. Full arc.',
];

/** Mystery — random bonus surprises */
const MYSTERY_PROMPTS: Array<() => WritingChallenge> = [
    // Double-length sprint
    () => ({
        tier: 'mystery',
        prompt: `DOUBLE TIME — ${pick(ONE_MINUTE_PROMPTS)}. Two minutes. Go.`,
        durationSeconds: 120,
        targetWords: 60,
    }),
    // Reverse prompt — write the ending first
    () => ({
        tier: 'mystery',
        prompt: `REVERSE — Write the LAST line of a song first. Then write backward toward the opening. 3 minutes.`,
        durationSeconds: 180,
        targetWords: 70,
    }),
    // Surprise theme mashup
    () => ({
        tier: 'mystery',
        prompt: `MASHUP — ${pick(ONE_MINUTE_PROMPTS)} + ${pick(ONE_MINUTE_PROMPTS)}. Weave them together. 3 minutes.`,
        durationSeconds: 180,
        targetWords: 75,
    }),
    // Chord feel — write about a chord
    () => {
        const chord = getRandomChord();
        return {
            tier: 'mystery',
            prompt: `CHORD FEEL — Listen to this ${chord.symbol} chord. Write what it makes you see. Keep writing until time runs out.`,
            durationSeconds: 150,
            targetWords: 50,
            chord,
        };
    },
];

function pick<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

const TIER_CONFIG: Record<Exclude<ChallengeTier, 'mystery'>, { seconds: number; target: number; pool: string[] }> = {
    one: { seconds: 60, target: 25, pool: ONE_MINUTE_PROMPTS },
    five: { seconds: 300, target: 150, pool: FIVE_MINUTE_PROMPTS },
    ten: { seconds: 600, target: 350, pool: TEN_MINUTE_PROMPTS },
};

export function rollChallenge(tier: ChallengeTier): WritingChallenge {
    if (tier === 'mystery') {
        return pick(MYSTERY_PROMPTS)();
    }
    const cfg = TIER_CONFIG[tier];
    return {
        tier,
        prompt: pick(cfg.pool),
        durationSeconds: cfg.seconds,
        targetWords: cfg.target,
    };
}

export const WHEEL_SEGMENTS: Array<{ tier: ChallengeTier; label: string; sublabel: string; color: string }> = [
    { tier: 'one', label: '1 MIN', sublabel: 'Quick burst', color: 'hsl(48, 95%, 58%)' },
    { tier: 'mystery', label: '???', sublabel: 'Mystery', color: 'hsl(280, 65%, 60%)' },
    { tier: 'five', label: '5 MIN', sublabel: 'Freewrite', color: 'hsl(160, 60%, 45%)' },
    { tier: 'mystery', label: '???', sublabel: 'Mystery', color: 'hsl(320, 70%, 55%)' },
    { tier: 'ten', label: '10 MIN', sublabel: 'Deep dive', color: 'hsl(200, 70%, 50%)' },
    { tier: 'one', label: '1 MIN', sublabel: 'Quick burst', color: 'hsl(72, 75%, 50%)' },
    { tier: 'five', label: '5 MIN', sublabel: 'Freewrite', color: 'hsl(95, 65%, 48%)' },
    { tier: 'mystery', label: '???', sublabel: 'Mystery', color: 'hsl(260, 60%, 55%)' },
    { tier: 'ten', label: '10 MIN', sublabel: 'Deep dive', color: 'hsl(185, 65%, 45%)' },
    { tier: 'one', label: '1 MIN', sublabel: 'Quick burst', color: 'hsl(38, 90%, 55%)' },
    { tier: 'five', label: '5 MIN', sublabel: 'Freewrite', color: 'hsl(140, 55%, 48%)' },
    { tier: 'mystery', label: '???', sublabel: 'Mystery', color: 'hsl(300, 55%, 55%)' },
];
