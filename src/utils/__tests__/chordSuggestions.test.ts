import { describe, it, expect } from 'vitest';
import { getSuggestedVoicings, VOICING_OPTIONS, VOICING_TOOLTIPS } from '../chordSuggestions';
import type { Chord } from '../musicTheory';

const makeChord = (numeral: string): Chord => ({
    root: 'C',
    quality: 'major',
    numeral,
    notes: ['C', 'E', 'G'],
    symbol: 'C',
});

describe('Chord Suggestions', () => {
    describe('getSuggestedVoicings', () => {
        it('should return extensions and description for I chord', () => {
            const result = getSuggestedVoicings(makeChord('I'), 'C');
            expect(result.extensions).toContain('maj7');
            expect(result.extensions).toContain('maj9');
            expect(result.extensions).toContain('6');
            expect(result.description).toContain('tonic');
        });

        it('should return dominant extensions for V chord', () => {
            const result = getSuggestedVoicings(makeChord('V'), 'C');
            expect(result.extensions).toContain('7');
            expect(result.extensions).toContain('9');
            expect(result.extensions).toContain('sus4');
            expect(result.description).toContain('dominant');
        });

        it('should return minor extensions for ii chord', () => {
            const result = getSuggestedVoicings(makeChord('ii'), 'C');
            expect(result.extensions).toContain('m7');
            expect(result.extensions).toContain('m9');
        });

        it('should return minor extensions for vi chord', () => {
            const result = getSuggestedVoicings(makeChord('vi'), 'C');
            expect(result.extensions).toContain('m');
            expect(result.extensions).toContain('m7');
        });

        it('should return iii suggestions', () => {
            const result = getSuggestedVoicings(makeChord('iii'), 'C');
            expect(result.extensions).toContain('m7');
            expect(result.description).toContain('mediant');
        });

        it('should return IV suggestions', () => {
            const result = getSuggestedVoicings(makeChord('IV'), 'C');
            expect(result.extensions).toContain('maj7');
            expect(result.description).toContain('subdominant');
        });

        it('should return vii° suggestions', () => {
            const result = getSuggestedVoicings(makeChord('vii°'), 'C');
            expect(result.extensions).toContain('dim');
            expect(result.extensions).toContain('m7♭5');
        });

        it('should return secondary dominant extensions for II', () => {
            const result = getSuggestedVoicings(makeChord('II'), 'C');
            expect(result.extensions).toContain('7');
            expect(result.description).toContain('secondary dominant');
        });

        it('should return secondary dominant extensions for III', () => {
            const result = getSuggestedVoicings(makeChord('III'), 'C');
            expect(result.extensions).toContain('7');
        });

        it('should extract base numeral from parenthetical notation', () => {
            const result = getSuggestedVoicings(makeChord('II (V of V)'), 'C');
            expect(result.extensions).toContain('7');
        });

        it('should return empty extensions for null chord', () => {
            const result = getSuggestedVoicings(null, 'C');
            expect(result.extensions).toEqual([]);
            expect(result.description).toBe('');
        });

        it('should return fallback for unknown numeral', () => {
            const result = getSuggestedVoicings(makeChord('bVII'), 'C');
            expect(result.extensions).toEqual([]);
            expect(result.description).toContain("doesn't fit");
        });

        it('should handle chord with no numeral', () => {
            const chord: Chord = { root: 'C', quality: 'major', notes: ['C', 'E', 'G'], symbol: 'C' };
            const result = getSuggestedVoicings(chord, 'C');
            expect(result.description).toContain("doesn't fit");
        });
    });

    describe('VOICING_OPTIONS', () => {
        it('should be a non-empty array', () => {
            expect(VOICING_OPTIONS.length).toBeGreaterThan(0);
        });

        it('should contain standard voicing types', () => {
            expect(VOICING_OPTIONS).toContain('maj');
            expect(VOICING_OPTIONS).toContain('7');
            expect(VOICING_OPTIONS).toContain('maj7');
            expect(VOICING_OPTIONS).toContain('m');
            expect(VOICING_OPTIONS).toContain('m7');
            expect(VOICING_OPTIONS).toContain('sus2');
            expect(VOICING_OPTIONS).toContain('sus4');
            expect(VOICING_OPTIONS).toContain('dim');
            expect(VOICING_OPTIONS).toContain('aug');
            expect(VOICING_OPTIONS).toContain('m7b5');
        });

        it('should have all strings', () => {
            VOICING_OPTIONS.forEach(option => {
                expect(typeof option).toBe('string');
            });
        });

        it('should have no duplicates', () => {
            expect(new Set(VOICING_OPTIONS).size).toBe(VOICING_OPTIONS.length);
        });
    });

    describe('VOICING_TOOLTIPS', () => {
        it('should have a tooltip for every VOICING_OPTIONS entry', () => {
            VOICING_OPTIONS.forEach(option => {
                expect(VOICING_TOOLTIPS).toHaveProperty(option);
                expect(typeof VOICING_TOOLTIPS[option]).toBe('string');
                expect(VOICING_TOOLTIPS[option].length).toBeGreaterThan(10);
            });
        });

        it('should have descriptive content', () => {
            expect(VOICING_TOOLTIPS['maj']).toContain('major triad');
            expect(VOICING_TOOLTIPS['7']).toContain('dominant');
            expect(VOICING_TOOLTIPS['dim']).toContain('unstable');
        });
    });
});
