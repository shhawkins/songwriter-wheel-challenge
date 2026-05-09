import { describe, it, expect, vi, afterEach } from 'vitest';
import { rollChallenge, WHEEL_SEGMENTS } from '../prompts';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('rollChallenge', () => {
    it('returns a 1-minute challenge for tier "one"', () => {
        const result = rollChallenge('one');
        expect(result.tier).toBe('one');
        expect(result.durationSeconds).toBe(60);
        expect(result.targetWords).toBe(25);
        expect(typeof result.prompt).toBe('string');
        expect(result.prompt.length).toBeGreaterThan(0);
    });

    it('returns a 5-minute challenge for tier "five"', () => {
        const result = rollChallenge('five');
        expect(result.tier).toBe('five');
        expect(result.durationSeconds).toBe(300);
        expect(result.targetWords).toBe(150);
    });

    it('returns a 10-minute challenge for tier "ten"', () => {
        const result = rollChallenge('ten');
        expect(result.tier).toBe('ten');
        expect(result.durationSeconds).toBe(600);
        expect(result.targetWords).toBe(350);
    });

    it('returns a mystery challenge for tier "mystery"', () => {
        const result = rollChallenge('mystery');
        expect(result.tier).toBe('mystery');
        expect(result.durationSeconds).toBeGreaterThan(0);
        expect(result.targetWords).toBeGreaterThan(0);
    });

    it('produces deterministic output when Math.random is fixed', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        const a = rollChallenge('one');
        vi.spyOn(Math, 'random').mockReturnValue(0);
        const b = rollChallenge('one');
        expect(a.prompt).toBe(b.prompt);
    });

    it('hits multiple distinct prompts across the pool', () => {
        const prompts = new Set<string>();
        for (let i = 0; i < 50; i++) {
            prompts.add(rollChallenge('five').prompt);
        }
        // 10 prompts in the five-minute pool — odds of <2 unique in 50 trials are vanishingly small
        expect(prompts.size).toBeGreaterThan(1);
    });
});

describe('WHEEL_SEGMENTS', () => {
    it('has 12 segments', () => {
        expect(WHEEL_SEGMENTS).toHaveLength(12);
    });

    it('only contains valid tier values', () => {
        const validTiers = new Set(['one', 'five', 'ten', 'mystery']);
        for (const segment of WHEEL_SEGMENTS) {
            expect(validTiers.has(segment.tier)).toBe(true);
        }
    });

    it('every segment has a label, sublabel, and color', () => {
        for (const segment of WHEEL_SEGMENTS) {
            expect(segment.label.length).toBeGreaterThan(0);
            expect(segment.sublabel.length).toBeGreaterThan(0);
            expect(segment.color).toMatch(/^hsl\(/);
        }
    });
});
