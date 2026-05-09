import { describe, it, expect } from 'vitest';
import { ACHIEVEMENTS, computeNewUnlocks, nextAchievement } from '../achievements';

describe('Achievements', () => {
    describe('ACHIEVEMENTS list', () => {
        it('should have ascending thresholds', () => {
            for (let i = 1; i < ACHIEVEMENTS.length; i++) {
                expect(ACHIEVEMENTS[i].threshold).toBeGreaterThan(ACHIEVEMENTS[i - 1].threshold);
            }
        });

        it('should have unique keys', () => {
            const keys = ACHIEVEMENTS.map(a => a.key);
            expect(new Set(keys).size).toBe(keys.length);
        });
    });

    describe('computeNewUnlocks', () => {
        it('returns no unlocks when total_sessions is 0', () => {
            expect(computeNewUnlocks({ total_sessions: 0 }, new Set())).toEqual([]);
        });

        it('returns first achievement after one session', () => {
            const result = computeNewUnlocks({ total_sessions: 1 }, new Set());
            expect(result).toHaveLength(1);
            expect(result[0].key).toBe('first_session');
        });

        it('returns multiple unlocks if user crosses several thresholds at once', () => {
            const result = computeNewUnlocks({ total_sessions: 10 }, new Set());
            expect(result.map(a => a.key)).toEqual([
                'first_session',
                'three_sessions',
                'ten_sessions',
            ]);
        });

        it('does not re-return already-unlocked achievements', () => {
            const result = computeNewUnlocks(
                { total_sessions: 10 },
                new Set(['first_session', 'three_sessions'])
            );
            expect(result.map(a => a.key)).toEqual(['ten_sessions']);
        });

        it('returns nothing if all crossed thresholds are already unlocked', () => {
            const allKeys = new Set(ACHIEVEMENTS.map(a => a.key));
            expect(computeNewUnlocks({ total_sessions: 100 }, allKeys)).toEqual([]);
        });
    });

    describe('nextAchievement', () => {
        it('returns the first achievement at zero sessions', () => {
            expect(nextAchievement({ total_sessions: 0 })?.key).toBe('first_session');
        });

        it('returns the next un-hit achievement', () => {
            expect(nextAchievement({ total_sessions: 1 })?.key).toBe('three_sessions');
            expect(nextAchievement({ total_sessions: 5 })?.key).toBe('ten_sessions');
        });

        it('returns null when all achievements are reached', () => {
            const max = ACHIEVEMENTS[ACHIEVEMENTS.length - 1].threshold;
            expect(nextAchievement({ total_sessions: max })).toBeNull();
            expect(nextAchievement({ total_sessions: max + 100 })).toBeNull();
        });
    });
});
